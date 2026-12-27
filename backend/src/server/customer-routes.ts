import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { isCustomerOfStore, issueAccessToken, verifyAccessToken } from '../auth/access-token.ts';
import { memoryRefreshRepository } from '../auth/memory-refresh-repository.ts';
import { hashPassword, verifyPassword } from '../auth/password.ts';
import { RefreshTokenService } from '../auth/refresh-tokens.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

interface Customer { id: string; storeId: string; name: string; email: string; locale: string; passwordHash: string; phone?: string }

interface Options {
  webOrigin: string;
  secret: string;
  sendLink: (email: string, url: string) => void;
  ordersOf: (storeId: string, customerId: string, phone: string | undefined) => { id: string }[];
}

const publicUser = ({ id, name, email, locale }: Customer) => ({ id, name, email, locale });

function email(body: Body): string {
  const value = text(body, 'email').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw invalid('email');
  return value;
}

/** حسابات العملاء: خاصة بكل متجر، في الذاكرة للتطوير */
export function createCustomerRoutes(options: Options) {
  const customers: Customer[] = [];
  const resets = new Map<string, { customerId: string; expiresAt: number }>();
  const sessions = new RefreshTokenService(memoryRefreshRepository());

  const find = (storeId: string, address: string) => customers.find((c) => c.storeId === storeId && c.email === address);

  async function add(storeId: string, name: string, address: string, password: string, locale: string, phone?: string) {
    const passwordHash = await hashPassword(password);
    if (find(storeId, address)) throw new HttpError(409, 'EMAIL_TAKEN');
    const customer = { id: randomUUID(), storeId, name, email: address, locale, passwordHash, phone };
    customers.push(customer);
    return customer;
  }

  function authenticate(request: IncomingMessage, storeId: string): Customer {
    const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const principal = verifyAccessToken(token, options.secret);
    if (!principal) {
      throw new HttpError(401, verifyAccessToken(token, options.secret, 0) ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED');
    }
    const customer = isCustomerOfStore(principal, storeId) ? customers.find((c) => c.id === principal.subjectId) : undefined;
    if (!customer) throw new HttpError(401, 'UNAUTHENTICATED');
    return customer;
  }

  /** path هو ما بعد /v1/storefront/:subdomain/. ترجع false إن لم يطابق */
  async function handle(
    request: IncomingMessage, response: ServerResponse, store: { id: string; subdomain: string }, path: string,
  ): Promise<boolean> {
    const setCookie = (value: string, maxAge: number) => response.setHeader('Set-Cookie',
      `rt_c=${value}; HttpOnly; SameSite=Lax; Path=/v1/storefront/${store.subdomain}/auth; Max-Age=${maxAge}`);
    const cookie = () => /(?:^|;\s*)rt_c=([^;]*)/.exec(request.headers.cookie ?? '')?.[1] ?? '';
    const requireCsrf = () => {
      if (request.headers.origin !== options.webOrigin || request.headers['x-csrf'] !== '1') {
        throw new HttpError(403, 'CSRF_INVALID');
      }
    };
    const startSession = (customer: Customer, refreshToken: string) => {
      setCookie(refreshToken, 30 * 24 * 60 * 60);
      const accessToken = issueAccessToken({ kind: 'customer', subjectId: customer.id, storeId: store.id }, options.secret);
      send(response, 200, { accessToken, expiresIn: 900, user: publicUser(customer) });
    };

    switch (`${request.method} ${path}`) {
      case 'POST auth/register': {
        const body = await readBody(request);
        const customer = await add(store.id, text(body, 'name', 1, 100), email(body),
          text(body, 'password', 8, 128), body.locale === 'en' ? 'en' : 'ar');
        send(response, 201, { user: publicUser(customer) });
        return true;
      }
      case 'POST auth/login': {
        const body = await readBody(request);
        const customer = find(store.id, email(body));
        const password = text(body, 'password', 1, 128);
        if (!customer || !(await verifyPassword(password, customer.passwordHash))) {
          throw new HttpError(401, 'INVALID_CREDENTIALS');
        }
        startSession(customer, await sessions.issue(customer.id));
        return true;
      }
      case 'POST auth/refresh': {
        requireCsrf();
        const next = await sessions.rotate(cookie());
        const customer = customers.find((c) => c.id === next.subjectId && c.storeId === store.id);
        if (!customer) throw new HttpError(401, 'UNAUTHENTICATED');
        startSession(customer, next.token);
        return true;
      }
      case 'POST auth/logout':
        requireCsrf();
        await sessions.revoke(cookie());
        setCookie('', 0);
        send(response, 204);
        return true;
      case 'POST auth/forgot-password': {
        const customer = find(store.id, email(await readBody(request)));
        if (customer) {
          const token = randomBytes(32).toString('base64url');
          resets.set(token, { customerId: customer.id, expiresAt: Date.now() + 3_600_000 });
          options.sendLink(customer.email, `${options.webOrigin}/store/${store.subdomain}/reset-password?token=${token}`);
        }
        send(response, 202);
        return true;
      }
      case 'POST auth/reset-password': {
        const body = await readBody(request);
        const password = text(body, 'password', 8, 128);
        const token = text(body, 'token');
        const entry = resets.get(token);
        const customer = customers.find((c) => c.id === entry?.customerId && c.storeId === store.id);
        if (!entry || !customer || entry.expiresAt < Date.now()) throw new HttpError(400, 'TOKEN_INVALID_OR_EXPIRED');
        resets.delete(token);
        customer.passwordHash = await hashPassword(password);
        await sessions.revokeAll(customer.id);
        send(response, 204);
        return true;
      }
      case 'GET auth/me':
        send(response, 200, { user: publicUser(authenticate(request, store.id)) });
        return true;
      default: {
        const [resource, id, extra] = path.split('/');
        if (request.method !== 'GET' || resource !== 'orders' || extra) return false;
        const customer = authenticate(request, store.id);
        const orders = options.ordersOf(store.id, customer.id, customer.phone);
        const found = id ? orders.find((o) => o.id === id) : orders;
        if (!found) throw new HttpError(404, 'NOT_FOUND');
        send(response, 200, found);
        return true;
      }
    }
  }

  /** للطلب: undefined للضيف، ورمز غير صالح يُرفض */
  const identify = (request: IncomingMessage, storeId: string) =>
    request.headers.authorization ? authenticate(request, storeId).id : undefined;

  return { add, handle, identify };
}
