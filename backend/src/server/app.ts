import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { issueAccessToken, verifyAccessToken } from '../auth/access-token.ts';
import { memoryRefreshRepository } from '../auth/memory-refresh-repository.ts';
import { hashPassword, verifyPassword } from '../auth/password.ts';
import { RefreshError, RefreshTokenService } from '../auth/refresh-tokens.ts';
import { PERMISSIONS } from '../rbac/permissions.ts';
import { HttpError, readBody, send, text, type Body } from './http.ts';
import { createStoreRoutes } from './store-routes.ts';
import { createShippingRoutes } from './shipping-routes.ts';
import { createAccountRoutes } from './account-routes.ts';
import { createCustomerRoutes } from './customer-routes.ts';
import { createTeamRoutes } from './team-routes.ts';
import { createProductRoutes, view as productView } from './product-routes.ts';
import { createCouponRoutes } from './coupon-routes.ts';
import { createCheckout } from './checkout.ts';
import { createCategoryRoutes } from './category-routes.ts';
import { createImageRoutes } from './image-routes.ts';
import { createWalletRoutes } from './wallet-routes.ts';
import { PROVIDERS, createSettingsRoutes, parseGatewayKeys } from './settings-routes.ts';
import { createThemeRoutes } from './theme-routes.ts';
import { SHOWCASE_STORES } from './showcase-seed.ts';
import { createAdminAuth, readAdminCookie, type AdminSeed } from './admin-auth.ts';
import { createAdminRoutes } from './admin-routes.ts';
import { createNotificationRoutes } from './notification-routes.ts';
import { createMarketplaceRoutes } from './marketplace-routes.ts';
import { createPlatformState } from '../admin/platform-state.ts';
import type { R2Config } from '../storage/r2.ts';
import { loadGeo } from '../geo/geo.ts';

/** خادم تطوير: البيانات في الذاكرة وتضيع عند إعادة التشغيل */
export interface AppOptions {
  webOrigin: string;
  secret: string;
  sendLink: (email: string, url: string) => void;
  demo?: { email: string; password: string };
  showcase?: boolean;
  adminSeed?: AdminSeed;
  r2?: R2Config;
  gatewayKeys?: string;
}

interface User { id: string; name: string; email: string; locale: string; passwordHash: string; verified: boolean }
interface OneTimeToken { userId: string; purpose: 'verify' | 'reset'; expiresAt: number }
const COOKIE = 'rt';
const HOUR = 60 * 60 * 1000;

function email(body: Body): string {
  const value = text(body, 'email').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'email', code: 'INVALID' }]);
  }
  return value;
}

const cookie = (value: string, maxAge: number): string =>
  `${COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/v1/auth; Max-Age=${maxAge}`;

const readCookie = (request: IncomingMessage): string | undefined =>
  request.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

const publicUser = ({ id, name, email, locale }: User) => ({ id, name, email, locale });

export async function createApp(options: AppOptions) {
  const users = new Map<string, User>();
  const tokens = new Map<string, OneTimeToken>();
  const hits = new Map<string, number[]>();
  const sessions = new RefreshTokenService(memoryRefreshRepository());
  // حالة المنصة المشتركة: التجار والمحافظ والتسعير والسجل (تتشاركها لوحة الأدمن مع بقية المسارات)
  const platform = createPlatformState(parseGatewayKeys(options.gatewayKeys).key);
  const adminAuth = createAdminAuth(options.secret, options.adminSeed ? [options.adminSeed] : []);
  await adminAuth.ready;
  const ensureMerchantFor = (userId: string) => {
    const user = users.get(userId);
    return platform.ensureMerchant(userId, user?.name ?? userId, user?.email ?? '', user?.email === options.demo?.email);
  };
  const storeRoutes = createStoreRoutes((storeId, roleId) => team.isRoleInUse(storeId, roleId));
  const team = createTeamRoutes({
    webOrigin: options.webOrigin,
    account: (id) => users.get(id),
    ensureMerchant: ensureMerchantFor,
    openStore: (storeId, withSamples) => {
      storeRoutes.open(storeId, withSamples);
      productRoutes.open(storeId, withSamples);
    },
    rolesOf: storeRoutes.rolesOf,
  });
  const productRoutes = createProductRoutes((storeId) => team.defaultLocaleOf(storeId));
  const geo = loadGeo();
  const shippingRoutes = createShippingRoutes(geo);
  const adminRoutes = createAdminRoutes({
    state: platform,
    requireAdmin: adminAuth.requireAdmin,
    allStores: team.allStores,
    storesOfMerchant: team.storesOfMerchant,
    setStoreStatus: team.setStatus,
    staff: { list: adminAuth.listAdmins, add: adminAuth.addAdmin, update: adminAuth.updateAdmin },
    allOrders: () => {
      const byId = new Map(team.allStores().map((s) => [s.id, s]));
      return storeRoutes.allOrders().map(({ storeId, order }) => ({
        storeId,
        order,
        storeName: byId.get(storeId)?.name ?? storeId,
        storeSubdomain: byId.get(storeId)?.subdomain ?? '',
      }));
    },
  });
  const accountRoutes = createAccountRoutes({
    webOrigin: options.webOrigin,
    state: platform,
    isUnlimitedActive: adminRoutes.isUnlimitedActive,
  });
  const couponRoutes = createCouponRoutes();
  const imageRoutes = createImageRoutes(options.r2);
  const walletRoutes = createWalletRoutes({
    state: platform,
    config: options.r2,
    storesOfMerchant: team.storesOfMerchant,
    lockedCountOf: storeRoutes.lockedCountOf,
  });
  const settingsRoutes = createSettingsRoutes(options.gatewayKeys, {
    record: (entry) => platform.recordAudit({ ...entry, actorName: users.get(entry.actorId)?.name ?? entry.actorId }),
    listForStore: (storeId) => platform.auditLogs.filter((e) => e.storeId === storeId),
  });
  const notificationRoutes = createNotificationRoutes({ state: platform, storesOfMerchant: team.storesOfMerchant });
  const marketplaceRoutes = createMarketplaceRoutes({ state: platform, storesOfMerchant: team.storesOfMerchant });
  // فك حجب الطلبات تلقائياً بعد شحن المحفظة أو رفع الحد (الأقدم أولا)
  platform.setUnlockHandler((merchantId, extraPriceMillis) => {
    const storeIds = new Set(team.storesOfMerchant(merchantId).map((s) => s.id));
    return storeRoutes.unlockForMerchant(storeIds, (orderId) => platform.debitOrderFee(merchantId, extraPriceMillis, orderId));
  });  const themeRoutes = createThemeRoutes(options.r2);
  const categoryRoutes = createCategoryRoutes({
    defaultLocaleOf: (storeId) => team.defaultLocaleOf(storeId), productsOf: productRoutes.productsOf });
  const checkout = createCheckout({ geo, productsOf: productRoutes.productsOf, shippingPrice: shippingRoutes.quote,
    quoteCoupon: couponRoutes.quote, addOrder: storeRoutes.addOrder });
  const customerRoutes = createCustomerRoutes({ ...options, ordersOf: storeRoutes.ordersOf });

  const byEmail = (value: string) => [...users.values()].find((user) => user.email === value);

  async function addUser(name: string, address: string, password: string, locale: string, verified: boolean) {
    const passwordHash = await hashPassword(password);
    if (byEmail(address)) throw new HttpError(409, 'EMAIL_TAKEN');
    const user = { id: randomUUID(), name, email: address, locale, passwordHash, verified };
    users.set(user.id, user);
    return user;
  }

  if (options.demo) {
    const user = await addUser('Demo Owner', options.demo.email, options.demo.password, 'ar', true);
    const { id } = team.add(user.id,
      { name: 'Demo Store', subdomain: 'demo', defaultLocale: 'ar', currency: 'EGP' }, true);
    const egypt = geo.countries().find((c) => c.name.en === 'Egypt');
    if (egypt) shippingRoutes.seed(id, egypt.id, '60');
    // عميل تجريبي بنفس كلمة مرور الحساب التجريبي
    await customerRoutes.add(id, 'Sara Ali', 'customer@matgr.test', options.demo.password, 'ar', '+201000000001');
    if (options.showcase) {
      for (const spec of SHOWCASE_STORES) {
        const created = team.add(user.id, { name: spec.name, subdomain: spec.subdomain, defaultLocale: 'ar', currency: 'EGP' }, false);
        if (egypt) shippingRoutes.seed(created.id, egypt.id, '60');
        themeRoutes.seedPublished(created.id, spec.theme);
        for (const product of spec.products) {
          productRoutes.seed(created.id, product);
        }
      }
    }
  }

  function link(user: User, purpose: OneTimeToken['purpose'], path: string): void {
    const token = randomBytes(32).toString('base64url');
    tokens.set(token, { userId: user.id, purpose, expiresAt: Date.now() + HOUR });
    options.sendLink(user.email, `${options.webOrigin}/${path}?token=${token}`);
  }

  function consume(body: Body, purpose: OneTimeToken['purpose']): User {
    const token = text(body, 'token');
    const entry = tokens.get(token);
    const user = entry && users.get(entry.userId);
    if (!user || entry.purpose !== purpose || entry.expiresAt < Date.now()) {
      throw new HttpError(400, 'TOKEN_INVALID_OR_EXPIRED');
    }
    tokens.delete(token);
    return user;
  }

  function authenticate(request: IncomingMessage): User {
    const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const principal = verifyAccessToken(token, options.secret);
    if (!principal) {
      // توقيع صحيح لكن منتهي
      throw new HttpError(401, verifyAccessToken(token, options.secret, 0) ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED');
    }
    const user = principal.kind === 'merchant' ? users.get(principal.subjectId) : undefined;
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED');
    const merchant = platform.merchantOfUser(user.id);
    if (merchant && !merchant.isActive) throw new HttpError(403, 'ACCOUNT_SUSPENDED');
    return user;
  }

  /** واجهة العملاء ترفض المتجر الموقوف كأنه غير موجود تجارياً */
  const storefrontStore = (subdomain: string) => {
    const store = team.bySubdomain(subdomain);
    if (!store) throw new HttpError(404, 'STORE_NOT_FOUND');
    if (store.status === 'suspended') throw new HttpError(403, 'STORE_SUSPENDED');
    return store;
  };

  function startSession(response: ServerResponse, user: User, refreshToken: string): void {
    response.setHeader('Set-Cookie', cookie(refreshToken, 30 * 24 * 60 * 60));
    const accessToken = issueAccessToken({ kind: 'merchant', subjectId: user.id }, options.secret);
    send(response, 200, { accessToken, expiresIn: 900, user: publicUser(user) });
  }

  function requireCsrf(request: IncomingMessage): void {
    if (request.headers.origin !== options.webOrigin || request.headers['x-csrf'] !== '1') {
      throw new HttpError(403, 'CSRF_INVALID');
    }
  }

  function limit(request: IncomingMessage, path: string, max = 10, identity?: string): void {
    const key = `${identity ?? request.socket.remoteAddress} ${path}`;
    const recent = (hits.get(key) ?? []).filter((at) => at > Date.now() - 60_000);
    if (recent.length >= max) throw new HttpError(429, 'RATE_LIMITED');
    hits.set(key, [...recent, Date.now()]);
  }

  async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const action = `${request.method} ${url.pathname}`;
    const isAdminRefresh = request.method === 'POST' && url.pathname === '/v1/admin/auth/refresh';
    const isRefresh = request.method === 'POST' && (url.pathname === '/v1/auth/refresh' || isAdminRefresh || /^\/v1\/storefront\/[^/]+\/auth\/refresh$/.test(url.pathname));
    if (isRefresh) {
      const rawCookie = isAdminRefresh ? readAdminCookie(request) : readCookie(request);
      const sessionKey = rawCookie ? createHash('sha256').update(rawCookie).digest('hex').slice(0, 16) : undefined;
      limit(request, url.pathname, 60, sessionKey);
    } else if (request.method === 'POST' && (url.pathname.startsWith('/v1/auth/') || url.pathname === '/v1/admin/auth/login' || url.pathname.endsWith('/orders/track') || /^\/v1\/storefront\/[^/]+\/orders$/.test(url.pathname) || /^\/v1\/storefront\/[^/]+\/auth\//.test(url.pathname))) {
      limit(request, url.pathname);
    }

    switch (action) {
      case 'POST /v1/auth/register': {
        const body = await readBody(request);
        const locale = body.locale === 'en' ? 'en' : 'ar';
        const user = await addUser(text(body, 'name', 1, 100), email(body), text(body, 'password', 8, 128), locale, false);
        const rawRef = typeof body.referralCode === 'string' ? body.referralCode.trim().toUpperCase() : '';
        if (rawRef) {
          const referrer = [...platform.merchants.values()].find((m) => m.referralCode === rawRef);
          if (referrer && referrer.userId !== user.id) {
            const merchant = ensureMerchantFor(user.id);
            if (!merchant.referredBy) merchant.referredBy = referrer.id;
          }
        }
        link(user, 'verify', 'verify-email');
        return send(response, 201, { user: publicUser(user) });
      }
      case 'POST /v1/auth/verify-email':
        consume(await readBody(request), 'verify').verified = true;
        return send(response, 204);
      case 'POST /v1/auth/login': {
        const body = await readBody(request);
        const user = byEmail(email(body));
        const password = text(body, 'password', 1, 128);
        if (!user || !(await verifyPassword(password, user.passwordHash))) throw new HttpError(401, 'INVALID_CREDENTIALS');
        if (!user.verified) throw new HttpError(403, 'EMAIL_NOT_VERIFIED');
        const merchant = platform.merchantOfUser(user.id);
        if (merchant && !merchant.isActive) throw new HttpError(403, 'ACCOUNT_SUSPENDED');
        return startSession(response, user, await sessions.issue(user.id));
      }
      case 'POST /v1/auth/refresh': {
        requireCsrf(request);
        const next = await sessions.rotate(readCookie(request) ?? '');
        const user = users.get(next.subjectId);
        if (!user) throw new HttpError(401, 'UNAUTHENTICATED');
        return startSession(response, user, next.token);
      }
      case 'POST /v1/auth/logout':
        requireCsrf(request);
        await sessions.revoke(readCookie(request) ?? '');
        response.setHeader('Set-Cookie', cookie('', 0));
        return send(response, 204);
      case 'POST /v1/auth/logout-all':
        await sessions.revokeAll(authenticate(request).id);
        response.setHeader('Set-Cookie', cookie('', 0));
        return send(response, 204);
      case 'POST /v1/auth/forgot-password': {
        const user = byEmail(email(await readBody(request)));
        if (user) link(user, 'reset', 'reset-password');
        return send(response, 202);
      }
      case 'POST /v1/auth/reset-password': {
        const body = await readBody(request);
        const password = text(body, 'password', 8, 128);
        const user = consume(body, 'reset');
        user.passwordHash = await hashPassword(password);
        await sessions.revokeAll(user.id);
        return send(response, 204);
      }
      case 'GET /v1/auth/me': {
        const user = authenticate(request);
        return send(response, 200, { user: publicUser(user), stores: team.storesOf(user.id) });
      }
      case 'PATCH /v1/auth/me': {
        const user = authenticate(request);
        const body = await readBody(request);
        const name = body.name === undefined ? user.name : text(body, 'name', 1, 100);
        if (body.locale !== undefined && body.locale !== 'ar' && body.locale !== 'en') {
          throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'locale', code: 'INVALID' }]);
        }
        Object.assign(user, { name, locale: body.locale ?? user.locale });
        return send(response, 200, { user: publicUser(user) });
      }
      case 'POST /v1/auth/change-password': {
        const user = authenticate(request);
        const body = await readBody(request);
        const next = text(body, 'newPassword', 8, 128);
        if (!(await verifyPassword(text(body, 'currentPassword', 1, 128), user.passwordHash))) {
          throw new HttpError(401, 'INVALID_CREDENTIALS');
        }
        user.passwordHash = await hashPassword(next);
        // تُلغى كل الجلسات وتُصدر جلسة جديدة لهذا المتصفح
        await sessions.revokeAll(user.id);
        response.setHeader('Set-Cookie', cookie(await sessions.issue(user.id), 30 * 24 * 60 * 60));
        return send(response, 204);
      }
      case 'GET /v1/auth/google':
        response.writeHead(302, { Location: `${options.webOrigin}/login?error=OAUTH_FAILED` }).end();
        return;
      case 'GET /v1/payment-providers':
        authenticate(request);
        return send(response, 200, PROVIDERS);
      case 'GET /v1/permissions':
        authenticate(request);
        return send(response, 200, PERMISSIONS);
      default: {
        // Webhooks بوابات الدفع: التحقق عبر توقيع المزود لا JWT
        const webhookMatch = /^\/v1\/webhooks\/payment\/([^/]+)\/([^/]+)$/.exec(url.pathname);
        if (webhookMatch && request.method === 'POST') {
          return settingsRoutes.handleWebhook(request, response, url, webhookMatch[1]!, webhookMatch[2]!);
        }
        // لوحة الأدمن: هوية وصلاحيات مستقلة عن التجار
        if (url.pathname.startsWith('/v1/admin/')) {
          if (await adminAuth.handleAuth(request, response, action, options.webOrigin)) return;
          if (await adminRoutes.handle(request, response, url)) return;
          throw new HttpError(404, 'NOT_FOUND');
        }
        if (/^\/v1\/(plans|subscription|referral)(\/|$)/.test(url.pathname)) {
          const user = authenticate(request);
          // في التطوير: الحساب التجريبي وحده يملك رصيداً
          if (await accountRoutes(request, response, action, user.id, user.email === options.demo?.email,
            { name: user.name, email: user.email })) return;
        }
        if (/^\/v1\/wallet(\/|$)/.test(url.pathname)) {
          const user = authenticate(request);
          if (await walletRoutes(request, response, action, user.id, user.email === options.demo?.email,
            { name: user.name, email: user.email })) return;
        }
        // سوق القوالب وشركات الشحن والمنصات (للتاجر المسجل)
        if (/^\/v1\/(themes|carriers|external-platforms)(\/|$)/.test(url.pathname)) {
          const user = authenticate(request);
          if (await marketplaceRoutes.handlePublicOrMerchant(request, response, url,
            user.id, user.name, user.email, user.email === options.demo?.email)) return;
        }
        // إشعارات التاجر عبر كل متاجره
        if (url.pathname === '/v1/notifications') {
          const user = authenticate(request);
          const merchant = ensureMerchantFor(user.id);
          if (await notificationRoutes.handleAccount(request, response, url, merchant.id)) return;
        }
        const [, governoratesOf] = /^\/v1\/geo\/countries\/([^/]+)\/governorates$/.exec(url.pathname) ?? [];
        const [, citiesOf] = /^\/v1\/geo\/governorates\/([^/]+)\/cities$/.exec(url.pathname) ?? [];
        if (request.method === 'GET') {
          if (url.pathname === '/v1/geo/countries') return send(response, 200, geo.countries());
          if (governoratesOf) return send(response, 200, geo.governorates(governoratesOf));
          if (citiesOf) return send(response, 200, geo.cities(citiesOf));
        }
        const shop = /^\/v1\/storefront\/([^/]+)\/orders\/track$/.exec(url.pathname)?.[1];
        if (shop && request.method === 'POST') {
          const store = storefrontStore(shop);
          return send(response, 200, storeRoutes.track(store.id, await readBody(request)));
        }
        const home = /^\/v1\/storefront\/([^/]+)$/.exec(url.pathname)?.[1];
        if (home && request.method === 'GET') {
          const store = storefrontStore(home);
          const theme = themeRoutes.published(store.id);
          // في التطوير: مصر دولة المتجر
          const countryId = geo.countries().find((c) => c.name.en === 'Egypt')?.id ?? null;
          return send(response, 200, { name: store.name, currency: store.currency,
            defaultLocale: store.defaultLocale, logoUrl: theme?.logo || null, countryId, theme });
        }
        const [, shopName, section, slug] =
          /^\/v1\/storefront\/([^/]+)\/(products|shipping|orders)(?:\/([^/]+))?$/.exec(url.pathname) ?? [];
        const isPublic = (request.method === 'GET' && (section === 'products' || (section === 'shipping' && !slug)))
          || (request.method === 'POST' && section === 'orders' && !slug);
        if (shopName && isPublic) {
          const store = storefrontStore(shopName);
          if (section === 'orders') {
            const customerId = customerRoutes.identify(request, store.id);
            return send(response, 201, checkout(store, await readBody(request), customerId));
          }
          if (section === 'shipping') {
            const price = shippingRoutes.quote(store.id, url.searchParams.get('governorateId') ?? '');
            return send(response, 200, price === null ? null : { price });
          }
          const active = productRoutes.productsOf(store.id).filter((p) => p.isActive);
          const sort = url.searchParams.get('sort');
          if (sort === 'latest') active.reverse();
          else if (sort === 'top') {
            const sold = storeRoutes.soldOf(store.id);
            active.sort((a, b) => (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0));
          } else if (sort !== null) throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'sort', code: 'INVALID' }]);
          if (slug) {
            let decodedSlug: string;
            try {
              decodedSlug = decodeURIComponent(slug);
            } catch {
              throw new HttpError(404, 'NOT_FOUND');
            }
            const product = active.find((p) => p.slug === decodedSlug);
            if (!product) throw new HttpError(404, 'NOT_FOUND');
            return send(response, 200, { ...productView(product), currency: store.currency });
          }
          const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page'))) || 1);
          const size = Math.min(100, Math.max(1, Math.trunc(Number(url.searchParams.get('limit'))) || 20));
          return send(response, 200,
            active.slice((page - 1) * size, page * size).map((p) => ({ ...productView(p), currency: store.currency })),
            { page, limit: size, total: active.length, totalPages: Math.ceil(active.length / size) });
        }
        const [, subdomain, rest] = /^\/v1\/storefront\/([^/]+)\/(.+)$/.exec(url.pathname) ?? [];
        if (subdomain && rest) {
          const store = storefrontStore(subdomain);
          if (await customerRoutes.handle(request, response, store, rest)) return;
        }
        if (/^\/v1\/(stores|invitations)(\/|$)/.test(url.pathname)) {
          const user = authenticate(request);
          if (await team.handle(request, response, url, user)) return;
          const [, storeId] = /^\/v1\/stores\/([^/]+)\//.exec(url.pathname) ?? [];
          if (storeId) {
            const permissions = team.permissionsOf(storeId, user.id);
            if (!permissions) throw new HttpError(404, 'STORE_NOT_FOUND');
            const headerSubdomain = request.headers['x-store-subdomain'];
            if (typeof headerSubdomain === 'string' && headerSubdomain.trim()) {
              const storeSubdomain = team.storesOf(user.id).find((s) => s.id === storeId)?.subdomain;
              if (storeSubdomain && headerSubdomain.trim().toLowerCase() !== storeSubdomain.toLowerCase()) {
                throw new HttpError(400, 'TENANT_MISMATCH');
              }
            }
            const [resource, ...rest] = url.pathname.split('/').slice(4);
            if (resource === 'shipping') {
              if (!permissions.includes('shipping:manage')) throw new HttpError(403, 'FORBIDDEN');
              return shippingRoutes.handle(request, response, storeId, rest);
            }
            if (resource === 'coupons') {
              if (!permissions.includes('coupons:manage')) throw new HttpError(403, 'FORBIDDEN');
              return couponRoutes.handle(request, response, storeId, rest);
            }
            if (resource === 'categories') {
              return categoryRoutes(request, response, storeId, rest, permissions);
            }
            if (resource === 'products' && rest[1] === 'images' && rest.length <= 3) {
              if (!permissions.includes('products:update')) throw new HttpError(403, 'FORBIDDEN');
              const product = productRoutes.productsOf(storeId).find((p) => p.id === rest[0]);
              const subdomain = team.storesOf(user.id).find((s) => s.id === storeId)?.subdomain;
              if (!product || !subdomain) throw new HttpError(404, 'NOT_FOUND');
              return imageRoutes(request, response, subdomain, product, rest[2]);
            }
            if (resource === 'products') {
              return productRoutes.handle(request, response, url, storeId, rest, permissions);
            }
            if (resource === 'theme') {
              const owned = team.storesOf(user.id).find((s) => s.id === storeId)!;
              if (await themeRoutes.handle(request, response, storeId, owned.subdomain, rest, permissions)) return;
            }
            if (await settingsRoutes(request, response, storeId, resource, rest, permissions, user.id)) return;
            // إشعارات المتجر وتكاملاته (البكسل ومفاتيح API)
            if (await notificationRoutes.handleStore(request, response, url, storeId, user.id,
              [resource, ...rest], permissions)) return;
            if (await marketplaceRoutes.handleStore(request, response, storeId, [resource, ...rest],
              permissions, user.id, user.name)) return;
            if (await storeRoutes.handle(request, response, url, storeId, permissions)) return;
          }
        }
        throw new HttpError(404, 'NOT_FOUND');
      }
    }
  }

  return createServer((request, response) => {
    if (request.headers.origin === options.webOrigin) {
      response.setHeader('Access-Control-Allow-Origin', options.webOrigin);
      response.setHeader('Access-Control-Allow-Credentials', 'true');
      response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-CSRF, X-Store-Subdomain');
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
      response.setHeader('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204).end();
      return;
    }
    route(request, response).catch((error: unknown) => {
      const known = error instanceof HttpError ? error
        : error instanceof RefreshError ? new HttpError(401, error.code)
        : new HttpError(500, 'INTERNAL');
      if (known.status === 500) console.error(error);
      response.writeHead(known.status, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ success: false, error: { code: known.message, details: known.details } }));
    });
  });
}
