import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import {
  formatCents2,
  formatDecimal,
  formatPercent2,
  formatRate4,
  parseMillis,
  type PlatformState,
} from '../admin/platform-state.ts';
import type { OrderRecord, Status } from '../orders/orders.ts';
import { STATUSES } from '../orders/orders.ts';
import { PERIODS, type Period } from '../orders/analytics.ts';
import type { RequireAdminFn } from './admin-types.ts';
import type { AdminAccount, AdminSeed } from './admin-auth.ts';
import { PLATFORM_ROLES, isPlatformRole } from '../rbac/admin-permissions.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

export interface AdminStoreView {
  id: string;
  name: string;
  subdomain: string;
  merchantId: string;
  ownerUserId: string;
  merchant: string;
  status: 'active' | 'suspended';
  currency: string;
  defaultLocale: string;
  createdAt: string;
}

export interface AdminOrderView {
  storeId: string;
  storeName: string;
  storeSubdomain: string;
  order: OrderRecord;
}

interface AdminRoutesDeps {
  state: PlatformState;
  requireAdmin: RequireAdminFn;
  allStores: () => AdminStoreView[];
  storesOfMerchant: (merchantId: string) => AdminStoreView[];
  setStoreStatus: (storeId: string, status: 'active' | 'suspended') => boolean;
  allOrders: () => AdminOrderView[];
  staff: {
    list: () => AdminAccount[];
    add: (seed: AdminSeed) => Promise<AdminAccount>;
    update: (id: string, changes: { name?: string; role?: AdminAccount['role']; isActive?: boolean }) => Promise<AdminAccount>;
  };
}

const cairoDay = (iso: string): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(iso));

const cairo = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });

function paginate<T>(items: readonly T[], url: URL): { slice: T[]; meta: { page: number; limit: number; total: number; totalPages: number } } {
  const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page'))) || 1);
  const limit = Math.min(100, Math.max(1, Math.trunc(Number(url.searchParams.get('limit'))) || 20));
  return {
    slice: items.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) },
  };
}

function reasonField(body: Body): string {
  return text(body, 'reason', 2, 500).trim();
}

function clientIp(request: IncomingMessage): string | undefined {
  // لا وسيط موثوق أمام الخادم: x-forwarded-for قابل للتزوير فلا يُقرأ
  return request.socket.remoteAddress;
}

function parseRate4(value: unknown): number | null {
  const raw = typeof value === 'number'
    ? (Number.isFinite(value) ? String(value) : '')
    : (typeof value === 'string' ? value.trim() : '');
  if (!/^\d{1,6}(\.\d{1,4})?$/.test(raw)) return null;
  const [whole = '0', frac = ''] = raw.split('.');
  const scaled = Number(whole) * 10_000 + Number(frac.padEnd(4, '0'));
  return scaled > 0 && Number.isSafeInteger(scaled) ? scaled : null;
}

function parsePercent(value: unknown): number | null {
  const millis = parseMillis(value, 2);
  if (millis === null || millis < 0 || millis > 100_000) return null;
  return Math.round(millis / 10);
}

function buckets(period: Period, today: string, offset: number): string[] {
  const [year = 0, month = 1, day = 1] = today.split('-').map(Number);
  const shift = (days: number) => new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10);
  if (period === 'today') {
    return Array.from({ length: 24 }, (_, hour) => `${shift(offset)} ${String(hour).padStart(2, '0')}`);
  }
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, i) =>
      new Date(Date.UTC(year, month - 1 - (11 - i) - offset * 12, 1)).toISOString().slice(0, 7));
  }
  const length = period === 'week' ? 7 : 30;
  return Array.from({ length }, (_, i) => shift(length - 1 - i + offset * length));
}

export function createAdminRoutes(deps: AdminRoutesDeps) {
  const { state, requireAdmin, allStores, storesOfMerchant, setStoreStatus, allOrders, staff } = deps;
  let unlimitedPlanActive = true;

  const staffView = ({ id, name, email, locale, role, isActive, createdAt }: AdminAccount) =>
    ({ id, name, email, locale, role, isActive, createdAt });

  const pricingView = () => ({
    freeOrdersPerMonth: String(state.pricing.freeOrdersPerMonth),
    extraOrderPrice: formatDecimal(state.pricing.extraOrderPriceMillis, 2),
    defaultCreditLimit: formatDecimal(state.pricing.defaultCreditLimitMillis, 2),
    unlimitedPriceUsd: formatCents2(state.pricing.unlimitedPriceUsdCents),
    usdEgpRate: formatRate4(state.pricing.usdEgpRateTenThousandths),
    referralPercent: formatPercent2(state.pricing.referralPercentHundredths),
    themeAuthorPercent: formatPercent2(state.pricing.themeAuthorPercentHundredths),
    unlimitedPriceEgp: formatDecimal(state.unlimitedPriceMillis(), 2),
    updatedAt: state.pricing.updatedAt,
  });

  function merchantView(merchantId: string) {
    const merchant = state.merchants.get(merchantId)!;
    const wallet = state.ensureWallet(merchant.id);
    const stores = storesOfMerchant(merchant.id);
    const sub = state.activeSubscriptionOf(merchant.id);
    return {
      id: merchant.id,
      userId: merchant.userId,
      name: merchant.name,
      email: merchant.email,
      stores: stores.length,
      balance: formatDecimal(wallet.balanceMillis, 2),
      creditLimit: formatDecimal(wallet.creditLimitMillis, 2),
      availableCredit: formatDecimal(wallet.balanceMillis + wallet.creditLimitMillis, 2),
      limitOverride: wallet.limitOverride,
      isActive: merchant.isActive,
      planKey: sub ? sub.planKey : 'free',
      subscriptionEndsAt: sub ? sub.endsAt : null,
      createdAt: merchant.createdAt,
    };
  }

  function themeView(theme: PlatformState['themes'][number]) {
    const purchasesCount = state.purchases.filter((p) => p.themeId === theme.id).length;
    return {
      id: theme.id,
      slug: theme.slug,
      version: theme.version,
      ownerMerchantId: theme.ownerMerchantId,
      ownerName: theme.ownerName,
      status: theme.status,
      priceEgp: formatDecimal(theme.priceMillis, 2),
      isActive: theme.isActive,
      definition: theme.definition,
      rejectionReason: theme.rejectionReason,
      purchasesCount,
      createdAt: theme.createdAt,
    };
  }

  function refreshTierWallets(): number {
    let totalUnlocked = 0;
    for (const wallet of state.wallets.values()) {
      if (wallet.limitOverride) continue;
      wallet.creditLimitMillis = state.computeTierLimitMillis(wallet.merchantId);
      wallet.updatedAt = new Date().toISOString();
      totalUnlocked += state.unlockMerchantOrders(wallet.merchantId);
    }
    return totalUnlocked;
  }

  async function handle(request: IncomingMessage, response: ServerResponse, url: URL): Promise<boolean> {
    if (!url.pathname.startsWith('/v1/admin/')) return false;
    const method = request.method;
    const subPath = url.pathname.slice('/v1/admin'.length);
    const parts = subPath.split('/').filter(Boolean);
    const ip = clientIp(request);

    // 1. التجار
    if (parts[0] === 'merchants') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:merchants', 'admin:merchants:read']);
        const search = url.searchParams.get('search')?.trim().toLowerCase();
        const isActive = url.searchParams.get('isActive');
        const sort = url.searchParams.get('sort') ?? '-createdAt';
        const rows = [...state.merchants.values()]
          .map((m) => merchantView(m.id))
          .filter((row) => {
            if (isActive === 'true' && !row.isActive) return false;
            if (isActive === 'false' && row.isActive) return false;
            if (search && !`${row.name} ${row.email}`.toLowerCase().includes(search)) return false;
            return true;
          });
        rows.sort((a, b) => {
          if (sort === 'name') return a.name.localeCompare(b.name);
          if (sort === '-name') return b.name.localeCompare(a.name);
          if (sort === 'stores') return a.stores - b.stores;
          if (sort === '-stores') return b.stores - a.stores;
          if (sort === 'creditLimit') return Number(a.creditLimit) - Number(b.creditLimit);
          if (sort === '-creditLimit') return Number(b.creditLimit) - Number(a.creditLimit);
          if (sort === 'createdAt') return a.createdAt.localeCompare(b.createdAt);
          return b.createdAt.localeCompare(a.createdAt);
        });
        const { slice, meta } = paginate(rows, url);
        send(response, 200, slice, meta);
        return true;
      }

      if (parts.length === 2 && parts[1] && method === 'GET') {
        requireAdmin(request, ['admin:merchants', 'admin:merchants:read']);
        if (!state.merchants.has(parts[1])) throw new HttpError(404, 'NOT_FOUND');
        send(response, 200, {
          ...merchantView(parts[1]),
          storesList: storesOfMerchant(parts[1]),
        });
        return true;
      }

      if (parts.length === 2 && parts[1] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:merchants']);
        const merchant = state.merchants.get(parts[1]);
        if (!merchant) throw new HttpError(404, 'NOT_FOUND');
        const body = await readBody(request);
        if (body.isActive !== undefined && typeof body.isActive !== 'boolean') throw invalid('isActive');
        const businessName = body.businessName === undefined ? merchant.name : text(body, 'businessName', 1, 120).trim();
        const reason = body.reason === undefined ? '' : text(body, 'reason', 2, 500).trim();
        if (body.isActive !== undefined) merchant.isActive = body.isActive;
        merchant.name = businessName;
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'merchant.updated',
          target: merchant.id,
          metadata: { isActive: merchant.isActive, businessName, reason },
          ip,
        });
        send(response, 200, merchantView(merchant.id));
        return true;
      }

      if (parts.length === 3 && parts[1] && parts[2] === 'credit-limit' && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:wallet']);
        const merchant = state.merchants.get(parts[1]);
        if (!merchant) throw new HttpError(404, 'NOT_FOUND');
        const body = await readBody(request);
        const reason = reasonField(body);
        const wallet = state.ensureWallet(merchant.id);
        let limitMillis: number | null;
        if (body.creditLimit === null) {
          limitMillis = null;
          wallet.limitOverride = false;
          wallet.creditLimitMillis = state.computeTierLimitMillis(merchant.id);
        } else {
          limitMillis = parseMillis(body.creditLimit, 2);
          if (limitMillis === null || limitMillis < 0) throw invalid('creditLimit');
          wallet.limitOverride = true;
          wallet.creditLimitMillis = limitMillis;
        }
        wallet.tierMonth = null;
        wallet.updatedAt = new Date().toISOString();
        const unlockedOrders = state.unlockMerchantOrders(merchant.id);
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'wallet.credit_limit',
          target: merchant.id,
          metadata: { creditLimit: limitMillis === null ? null : formatDecimal(limitMillis, 2), reason, unlockedOrders },
          ip,
        });
        for (const store of storesOfMerchant(merchant.id)) {
          state.pushNotification({
            storeId: store.id,
            userId: store.ownerUserId,
            type: 'wallet.credit_limit',
            payload: { creditLimit: formatDecimal(wallet.creditLimitMillis, 2), reason },
          });
        }
        send(response, 200, {
          merchantId: merchant.id,
          balance: formatDecimal(wallet.balanceMillis, 2),
          creditLimit: formatDecimal(wallet.creditLimitMillis, 2),
          availableCredit: formatDecimal(wallet.balanceMillis + wallet.creditLimitMillis, 2),
          limitOverride: wallet.limitOverride,
          unlockedOrders,
        });
        return true;
      }
    }

    // 2. المتاجر
    if (parts[0] === 'stores') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:stores', 'admin:stores:read']);
        const status = url.searchParams.get('status');
        const merchantId = url.searchParams.get('merchantId');
        const search = url.searchParams.get('search')?.trim().toLowerCase();
        const rows = allStores().filter((store) => {
          if (status && store.status !== status) return false;
          if (merchantId && store.merchantId !== merchantId) return false;
          if (search && !`${store.name} ${store.subdomain} ${store.merchant}`.toLowerCase().includes(search)) return false;
          return true;
        });
        const { slice, meta } = paginate(rows, url);
        send(response, 200, slice, meta);
        return true;
      }

      if (parts.length === 2 && parts[1] && method === 'GET') {
        requireAdmin(request, ['admin:stores', 'admin:stores:read']);
        const store = allStores().find((s) => s.id === parts[1]);
        if (!store) throw new HttpError(404, 'NOT_FOUND');
        send(response, 200, store);
        return true;
      }

      if (parts.length === 3 && parts[1] && parts[2] === 'status' && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:stores']);
        const body = await readBody(request);
        const status = body.status;
        if (status !== 'active' && status !== 'suspended') throw invalid('status');
        const reason = reasonField(body);
        if (!setStoreStatus(parts[1], status)) throw new HttpError(404, 'NOT_FOUND');
        const updated = allStores().find((s) => s.id === parts[1])!;
        state.recordAudit({
          storeId: updated.id,
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'store.status',
          target: updated.id,
          metadata: { status, reason },
          ip,
        });
        state.pushNotification({
          storeId: updated.id,
          userId: updated.ownerUserId,
          type: 'store.status',
          payload: { status, reason },
        });
        send(response, 200, updated);
        return true;
      }
    }

    // 3. طلبات شحن المحفظة
    if (parts[0] === 'wallet' && parts[1] === 'topup-requests') {
      if (parts.length === 2 && method === 'GET') {
        requireAdmin(request, ['admin:wallet']);
        const status = url.searchParams.get('status');
        const merchantId = url.searchParams.get('merchantId');
        const search = url.searchParams.get('search')?.trim().toLowerCase();
        const rows = [...state.wallets.values()]
          .flatMap((w) => w.topups.map((t) => ({ ...t, merchantId: w.merchantId })))
          .filter((row) => {
            if (status && row.status !== status) return false;
            if (merchantId && row.merchantId !== merchantId) return false;
            if (search && !`${row.merchant} ${row.senderName} ${row.senderPhone}`.toLowerCase().includes(search)) return false;
            return true;
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const { slice, meta } = paginate(rows, url);
        send(response, 200, slice, meta);
        return true;
      }

      if (parts.length === 3 && parts[2] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:wallet']);
        const body = await readBody(request);
        if (typeof body.approve !== 'boolean') throw invalid('approve');
        const reason = body.approve ? (body.reason === undefined ? null : text(body, 'reason', 1, 500).trim()) : reasonField(body);
        let foundWallet = null;
        let foundTopup = null;
        for (const wallet of state.wallets.values()) {
          const hit = wallet.topups.find((t) => t.id === parts[2]);
          if (hit) {
            foundWallet = wallet;
            foundTopup = hit;
            break;
          }
        }
        if (!foundWallet || !foundTopup) throw new HttpError(404, 'NOT_FOUND');
        if (foundTopup.status !== 'pending') throw new HttpError(409, 'TOPUP_ALREADY_REVIEWED');

        const now = new Date().toISOString();
        foundTopup.status = body.approve ? 'approved' : 'rejected';
        foundTopup.reviewedBy = admin.id;
        foundTopup.reviewedAt = now;
        foundTopup.rejectionReason = reason;

        let unlockedOrders = 0;
        if (body.approve) {
          const amountMillis = parseMillis(foundTopup.amount, 3) ?? 0;
          foundWallet.balanceMillis += amountMillis;
          foundWallet.updatedAt = now;
          foundWallet.transactions.push({
            id: randomUUID(),
            type: 'topup',
            amount: formatDecimal(amountMillis, 2),
            balanceAfter: formatDecimal(foundWallet.balanceMillis, 2),
            referenceType: 'topup',
            referenceId: foundTopup.id,
            createdAt: now,
          });
          unlockedOrders = state.unlockMerchantOrders(foundWallet.merchantId);
        }

        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: body.approve ? 'topup.approved' : 'topup.rejected',
          target: foundTopup.id,
          metadata: { merchantId: foundWallet.merchantId, amount: foundTopup.amount, reason, unlockedOrders },
          ip,
        });
        for (const store of storesOfMerchant(foundWallet.merchantId)) {
          state.pushNotification({
            storeId: store.id,
            userId: store.ownerUserId,
            type: body.approve ? 'wallet.topup_approved' : 'wallet.topup_rejected',
            payload: { requestId: foundTopup.id, amount: foundTopup.amount, reason },
          });
        }

        send(response, 200, {
          ...foundTopup,
          merchantId: foundWallet.merchantId,
          balance: formatDecimal(foundWallet.balanceMillis, 2),
          unlockedOrders,
        });
        return true;
      }
    }

    // 4. التسعير وفئات حد الدين
    if (parts[0] === 'pricing' && parts.length === 1) {
      if (method === 'GET') {
        requireAdmin(request, ['admin:pricing']);
        send(response, 200, pricingView());
        return true;
      }
      if (method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:pricing']);
        const body = await readBody(request);
        const reason = reasonField(body);
        if (body.freeOrdersPerMonth !== undefined) {
          const raw = typeof body.freeOrdersPerMonth === 'number' ? String(body.freeOrdersPerMonth)
            : typeof body.freeOrdersPerMonth === 'string' ? body.freeOrdersPerMonth.trim() : '';
          if (!/^\d{1,7}$/.test(raw)) throw invalid('freeOrdersPerMonth');
          state.pricing.freeOrdersPerMonth = Number(raw);
        }
        if (body.extraOrderPrice !== undefined) {
          const millis = parseMillis(body.extraOrderPrice, 2);
          if (millis === null || millis < 0) throw invalid('extraOrderPrice');
          state.pricing.extraOrderPriceMillis = millis;
        }
        if (body.defaultCreditLimit !== undefined) {
          const millis = parseMillis(body.defaultCreditLimit, 2);
          if (millis === null || millis < 0) throw invalid('defaultCreditLimit');
          state.pricing.defaultCreditLimitMillis = millis;
        }
        if (body.unlimitedPriceUsd !== undefined) {
          const millis = parseMillis(body.unlimitedPriceUsd, 2);
          if (millis === null || millis <= 0) throw invalid('unlimitedPriceUsd');
          state.pricing.unlimitedPriceUsdCents = Math.round(millis / 10);
        }
        if (body.usdEgpRate !== undefined) {
          const rate = parseRate4(body.usdEgpRate);
          if (rate === null) throw invalid('usdEgpRate');
          state.pricing.usdEgpRateTenThousandths = rate;
        }
        if (body.referralPercent !== undefined) {
          const pct = parsePercent(body.referralPercent);
          if (pct === null) throw invalid('referralPercent');
          state.pricing.referralPercentHundredths = pct;
        }
        if (body.themeAuthorPercent !== undefined) {
          const pct = parsePercent(body.themeAuthorPercent);
          if (pct === null) throw invalid('themeAuthorPercent');
          state.pricing.themeAuthorPercentHundredths = pct;
        }
        state.pricing.updatedAt = new Date().toISOString();
        const unlockedOrders = refreshTierWallets();
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'pricing.updated',
          target: 'pricing_rules',
          metadata: { ...pricingView(), reason, unlockedOrders },
          ip,
        });
        send(response, 200, { ...pricingView(), unlockedOrders });
        return true;
      }
    }

    if (parts[0] === 'credit-tiers') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:pricing', 'admin:wallet']);
        const sorted = [...state.creditTiers]
          .sort((a, b) => a.minTopupMillis - b.minTopupMillis)
          .map((tier) => ({
            id: tier.id,
            minTopup: formatDecimal(tier.minTopupMillis, 2),
            creditLimit: tier.creditLimitMillis === null ? null : formatDecimal(tier.creditLimitMillis, 2),
            updatedAt: tier.updatedAt,
          }));
        send(response, 200, sorted);
        return true;
      }
      if (parts.length === 2 && parts[1] && method === 'PUT') {
        const admin = requireAdmin(request, ['admin:pricing']);
        const minTopupMillis = parseMillis(parts[1], 2);
        if (minTopupMillis === null || minTopupMillis < 0) throw invalid('minTopup');
        const body = await readBody(request);
        const reason = reasonField(body);
        const limitMillis = body.creditLimit === null ? null : parseMillis(body.creditLimit, 2);
        if (limitMillis !== null && limitMillis < 0) throw invalid('creditLimit');
        const existing = state.creditTiers.find((t) => t.minTopupMillis === minTopupMillis);
        const now = new Date().toISOString();
        let tierId: string;
        if (existing) {
          existing.creditLimitMillis = limitMillis;
          existing.updatedAt = now;
          tierId = existing.id;
        } else {
          tierId = randomUUID();
          state.creditTiers.push({ id: tierId, minTopupMillis, creditLimitMillis: limitMillis, updatedAt: now });
        }
        const unlockedOrders = refreshTierWallets();
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'wallet.credit_tier',
          target: tierId,
          metadata: {
            minTopup: formatDecimal(minTopupMillis, 2),
            creditLimit: limitMillis === null ? null : formatDecimal(limitMillis, 2),
            reason,
            unlockedOrders,
          },
          ip,
        });
        send(response, 200, {
          id: tierId,
          minTopup: formatDecimal(minTopupMillis, 2),
          creditLimit: limitMillis === null ? null : formatDecimal(limitMillis, 2),
          updatedAt: now,
          unlockedOrders,
        });
        return true;
      }
    }

    // 5. سجل التدقيق
    if (parts[0] === 'audit-logs' && parts.length === 1 && method === 'GET') {
      requireAdmin(request, ['admin:audit']);
      const action = url.searchParams.get('action');
      const actorId = url.searchParams.get('actorId');
      const actorType = url.searchParams.get('actorType');
      const storeId = url.searchParams.get('storeId');
      const target = url.searchParams.get('target');
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      const search = url.searchParams.get('search')?.trim().toLowerCase();
      for (const [field, value] of [['from', from], ['to', to]] as const) {
        if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid(field);
      }
      const rows = [...state.auditLogs]
        .reverse()
        .filter((entry) => {
          const day = cairoDay(entry.createdAt);
          if (action && entry.action !== action) return false;
          if (actorId && entry.actorId !== actorId) return false;
          if (actorType && entry.actorType !== actorType) return false;
          if (storeId && entry.storeId !== storeId) return false;
          if (target && entry.target !== target) return false;
          if (from && day < from) return false;
          if (to && day > to) return false;
          if (search && !`${entry.action} ${entry.actorName} ${entry.target}`.toLowerCase().includes(search)) return false;
          return true;
        });
      const { slice, meta } = paginate(rows, url);
      send(response, 200, slice, meta);
      return true;
    }

    // 6. الطلبات عبر المتاجر
    if (parts[0] === 'orders' && parts.length === 1 && method === 'GET') {
      requireAdmin(request, ['admin:orders:read']);
      const storeId = url.searchParams.get('storeId');
      const status = url.searchParams.get('status');
      const isLocked = url.searchParams.get('isLocked');
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      const search = url.searchParams.get('search')?.trim().toLowerCase();
      for (const [field, value] of [['from', from], ['to', to]] as const) {
        if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid(field);
      }
      if (status && !STATUSES.includes(status as Status)) throw invalid('status');
      const rows = allOrders()
        .filter(({ storeId: sid, order }) => {
          const day = cairoDay(order.createdAt);
          if (storeId && sid !== storeId) return false;
          if (status && order.status !== status) return false;
          if (isLocked === 'true' && !order.isLocked) return false;
          if (isLocked === 'false' && order.isLocked) return false;
          if (from && day < from) return false;
          if (to && day > to) return false;
          if (search) {
            const haystack = order.isLocked ? `${order.number} ${sid}` : `${order.number} ${order.customerName} ${order.customerPhone} ${sid}`;
            if (!haystack.toLowerCase().includes(search)) return false;
          }
          return true;
        })
        .sort((a, b) => b.order.createdAt.localeCompare(a.order.createdAt));
      const { slice, meta } = paginate(rows, url);
      send(response, 200, slice.map(({ storeId: sid, storeName, storeSubdomain, order }) => ({
        id: order.id,
        storeId: sid,
        storeName,
        storeSubdomain,
        number: order.number,
        status: order.status,
        isLocked: order.isLocked,
        total: order.total,
        currency: order.currency,
        itemsCount: order.items?.length ?? 1,
        createdAt: order.createdAt,
        customer: order.isLocked ? null : { name: order.customerName, phone: order.customerPhone },
      })), meta);
      return true;
    }

    // 7. إحصائيات المنصة
    if (parts[0] === 'stats' && parts.length === 1 && method === 'GET') {
      requireAdmin(request, [
        'admin:audit', 'admin:stores', 'admin:stores:read', 'admin:merchants', 'admin:merchants:read',
        'admin:wallet', 'admin:pricing', 'admin:orders:read',
      ]);
      const period = (url.searchParams.get('period') ?? 'month') as Period;
      if (!PERIODS.includes(period)) throw invalid('period');
      const stores = allStores();
      const orders = allOrders();
      const now = new Date();
      const today = cairo.format(now).slice(0, 10);
      const keyOf = (o: OrderRecord) =>
        cairo.format(new Date(o.createdAt)).slice(0, period === 'today' ? 13 : period === 'year' ? 7 : 10);
      const lost = (o: OrderRecord) => ['cancelled', 'returned', 'refunded'].includes(o.status);
      const salesOf = (list: readonly OrderRecord[]) =>
        list.filter((o) => !lost(o)).reduce((sum, o) => sum + Math.round(Number(o.total) * 1000), 0) / 1000;

      const series = (offset: number) => buckets(period, today, offset).map((start) => {
        const found = orders.filter((item) => keyOf(item.order) === start).map((item) => item.order);
        return {
          start,
          orders: found.length,
          sales: salesOf(found),
          delivered: found.filter((o) => o.status === 'delivered').length,
          returned: found.filter((o) => o.status === 'returned').length,
        };
      });

      const delivered = orders.filter((item) => item.order.status === 'delivered').length;
      const returned = orders.filter((item) => item.order.status === 'returned').length;
      const closed = delivered + returned;
      const pendingTopups = [...state.wallets.values()].flatMap((w) => w.topups).filter((t) => t.status === 'pending');
      const pendingTopupsMillis = pendingTopups.reduce((sum, t) => sum + (parseMillis(t.amount, 3) ?? 0), 0);
      const activeSubscriptionsCount = state.subscriptions.filter(
        (s) => Date.parse(s.startsAt) <= now.getTime() && Date.parse(s.endsAt) > now.getTime(),
      ).length;

      const byStatus = new Map<Status, number>();
      for (const { order } of orders) byStatus.set(order.status, (byStatus.get(order.status) ?? 0) + 1);

      const storeSales = new Map<string, { storeId: string; name: string; subdomain: string; orders: number; sales: number }>();
      for (const item of orders) {
        const entry = storeSales.get(item.storeId) ?? { storeId: item.storeId, name: item.storeName, subdomain: item.storeSubdomain, orders: 0, sales: 0 };
        entry.orders += 1;
        if (!lost(item.order)) entry.sales = Math.round((entry.sales + Number(item.order.total)) * 1000) / 1000;
        storeSales.set(item.storeId, entry);
      }

      send(response, 200, {
        period,
        merchantsCount: state.merchants.size,
        storesCount: stores.length,
        activeStoresCount: stores.filter((s) => s.status === 'active').length,
        suspendedStoresCount: stores.filter((s) => s.status === 'suspended').length,
        ordersCount: orders.length,
        lockedOrdersCount: orders.filter((item) => item.order.isLocked).length,
        sales: salesOf(orders.map((o) => o.order)),
        deliveryRate: closed ? delivered / closed : null,
        pendingTopupsCount: pendingTopups.length,
        pendingTopupsAmount: formatDecimal(pendingTopupsMillis, 2),
        activeSubscriptionsCount,
        current: series(0),
        previous: series(1),
        statuses: [...byStatus].map(([status, count]) => ({ status, count })),
        topStores: [...storeSales.values()].sort((a, b) => b.sales - a.sales).slice(0, 10),
      });
      return true;
    }

    // 8. الإشعارات (لوحة الأدمن)
    if (parts[0] === 'notifications') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:stores', 'admin:stores:read', 'admin:merchants', 'admin:merchants:read', 'admin:wallet']);
        const storeId = url.searchParams.get('storeId');
        const type = url.searchParams.get('type');
        const names = new Map(allStores().map((s) => [s.id, s.name]));
        const rows = [...state.notifications]
          .reverse()
          .filter((n) => (!storeId || n.storeId === storeId) && (!type || n.type === type))
          .map((n) => ({ ...n, storeName: names.get(n.storeId) ?? n.storeId }));
        const { slice, meta } = paginate(rows, url);
        send(response, 200, slice, meta);
        return true;
      }
      if (parts.length === 1 && method === 'POST') {
        const admin = requireAdmin(request, ['admin:stores', 'admin:merchants']);
        const body = await readBody(request);
        const storeId = text(body, 'storeId', 1, 100);
        const store = allStores().find((s) => s.id === storeId);
        if (!store) throw new HttpError(404, 'STORE_NOT_FOUND');
        const type = text(body, 'type', 2, 60).trim();
        const title = text(body, 'title', 1, 160).trim();
        const message = text(body, 'message', 1, 1000).trim();
        const userId = body.userId === undefined || body.userId === null ? store.ownerUserId : text(body, 'userId', 1, 100);
        const record = state.pushNotification({ storeId, userId, type, payload: { title, message, sentBy: admin.id } });
        state.recordAudit({
          storeId,
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'notification.sent',
          target: record.id,
          metadata: { type, userId },
          ip,
        });
        send(response, 201, { ...record, storeName: store.name });
        return true;
      }
    }

    // 9. سوق القوالب (مراجعة الأدمن)
    if (parts[0] === 'themes') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:themes']);
        const status = url.searchParams.get('status');
        const search = url.searchParams.get('search')?.trim().toLowerCase();
        const rows = state.themes
          .filter((t) => (!status || t.status === status) && (!search || t.slug.toLowerCase().includes(search)))
          .map(themeView);
        const { slice, meta } = paginate(rows, url);
        send(response, 200, slice, meta);
        return true;
      }

      if (parts.length === 3 && parts[1] && parts[2] === 'review' && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:themes']);
        const theme = state.themes.find((t) => t.id === parts[1]);
        if (!theme) throw new HttpError(404, 'NOT_FOUND');
        const body = await readBody(request);
        if (typeof body.approve !== 'boolean') throw invalid('approve');
        const priceMillis = parseMillis(body.priceEgp, 2);
        if (priceMillis === null || priceMillis < 0) throw invalid('priceEgp');
        const reason = body.approve
          ? (body.reason === undefined ? null : text(body, 'reason', 1, 500).trim())
          : reasonField(body);
        theme.status = body.approve ? 'approved' : 'rejected';
        theme.priceMillis = priceMillis;
        theme.rejectionReason = reason;
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'theme.review',
          target: theme.id,
          metadata: { slug: theme.slug, approve: body.approve, priceEgp: formatDecimal(priceMillis, 2), reason },
          ip,
        });
        if (theme.ownerMerchantId) {
          for (const store of storesOfMerchant(theme.ownerMerchantId)) {
            state.pushNotification({
              storeId: store.id,
              userId: store.ownerUserId,
              type: 'theme.reviewed',
              payload: { themeId: theme.id, slug: theme.slug, status: theme.status, reason },
            });
          }
        }
        send(response, 200, themeView(theme));
        return true;
      }

      if (parts.length === 2 && parts[1] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:themes']);
        const theme = state.themes.find((t) => t.id === parts[1]);
        if (!theme) throw new HttpError(404, 'NOT_FOUND');
        const body = await readBody(request);
        if (body.isActive !== undefined && typeof body.isActive !== 'boolean') throw invalid('isActive');
        if (body.priceEgp !== undefined) {
          const priceMillis = parseMillis(body.priceEgp, 2);
          if (priceMillis === null || priceMillis < 0) throw invalid('priceEgp');
          theme.priceMillis = priceMillis;
        }
        if (body.isActive !== undefined) theme.isActive = body.isActive;
        const reason = body.reason === undefined ? '' : text(body, 'reason', 2, 500).trim();
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'theme.updated',
          target: theme.id,
          metadata: { slug: theme.slug, isActive: theme.isActive, priceEgp: formatDecimal(theme.priceMillis, 2), reason },
          ip,
        });
        send(response, 200, themeView(theme));
        return true;
      }
    }

    // 10. الباقات والاشتراكات
    if (parts[0] === 'plans') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:pricing']);
        send(response, 200, [
          { key: 'free', priceUsd: '0.00', priceEgp: '0.00', isActive: true },
          {
            key: 'unlimited',
            priceUsd: formatCents2(state.pricing.unlimitedPriceUsdCents),
            priceEgp: formatDecimal(state.unlimitedPriceMillis(), 2),
            isActive: unlimitedPlanActive,
          },
        ]);
        return true;
      }
      if (parts.length === 2 && parts[1] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:pricing']);
        if (parts[1] !== 'unlimited') throw invalid('key');
        const body = await readBody(request);
        const reason = reasonField(body);
        if (body.priceUsd !== undefined) {
          const millis = parseMillis(body.priceUsd, 2);
          if (millis === null || millis <= 0) throw invalid('priceUsd');
          state.pricing.unlimitedPriceUsdCents = Math.round(millis / 10);
          state.pricing.updatedAt = new Date().toISOString();
        }
        if (body.isActive !== undefined) {
          if (typeof body.isActive !== 'boolean') throw invalid('isActive');
          unlimitedPlanActive = body.isActive;
        }
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'plan.updated',
          target: 'unlimited',
          metadata: {
            priceUsd: formatCents2(state.pricing.unlimitedPriceUsdCents),
            isActive: unlimitedPlanActive,
            reason,
          },
          ip,
        });
        send(response, 200, {
          key: 'unlimited',
          priceUsd: formatCents2(state.pricing.unlimitedPriceUsdCents),
          priceEgp: formatDecimal(state.unlimitedPriceMillis(), 2),
          isActive: unlimitedPlanActive,
        });
        return true;
      }
    }

    if (parts[0] === 'subscriptions' && parts.length === 1 && method === 'GET') {
      requireAdmin(request, ['admin:wallet', 'admin:pricing']);
      const merchantId = url.searchParams.get('merchantId');
      const active = url.searchParams.get('active');
      const now = Date.now();
      const rows = [...state.subscriptions]
        .reverse()
        .filter((s) => {
          if (merchantId && s.merchantId !== merchantId) return false;
          const isCurrent = Date.parse(s.startsAt) <= now && Date.parse(s.endsAt) > now;
          if (active === 'true' && !isCurrent) return false;
          if (active === 'false' && isCurrent) return false;
          return true;
        });
      const { slice, meta } = paginate(rows, url);
      send(response, 200, slice, meta);
      return true;
    }

    // 11. شركات الشحن ومنصات التكامل الخارجي
    if (parts[0] === 'carriers') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:stores', 'admin:stores:read']);
        send(response, 200, [...state.carriers.values()]);
        return true;
      }
      if (parts.length === 2 && parts[1] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:stores']);
        const carrier = state.carriers.get(parts[1]);
        if (!carrier) throw new HttpError(404, 'NOT_FOUND');
        const body = await readBody(request);
        if (body.isActive !== undefined && typeof body.isActive !== 'boolean') throw invalid('isActive');
        if (body.name !== undefined) carrier.name = text(body, 'name', 1, 80).trim();
        if (body.isActive !== undefined) carrier.isActive = body.isActive;
        const reason = body.reason === undefined ? '' : text(body, 'reason', 2, 500).trim();
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'carrier.updated',
          target: carrier.key,
          metadata: { name: carrier.name, isActive: carrier.isActive, reason },
          ip,
        });
        send(response, 200, carrier);
        return true;
      }
    }

    if (parts[0] === 'platforms') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:stores', 'admin:stores:read']);
        send(response, 200, [...state.externalPlatforms.values()]);
        return true;
      }
      if (parts.length === 2 && parts[1] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:stores']);
        const platform = state.externalPlatforms.get(parts[1]);
        if (!platform) throw new HttpError(404, 'NOT_FOUND');
        const body = await readBody(request);
        if (body.isActive !== undefined && typeof body.isActive !== 'boolean') throw invalid('isActive');
        if (body.kind !== undefined && body.kind !== 'affiliate' && body.kind !== 'dropshipping') throw invalid('kind');
        if (body.name !== undefined) platform.name = text(body, 'name', 1, 80).trim();
        if (body.isActive !== undefined) platform.isActive = body.isActive;
        if (body.kind !== undefined) platform.kind = body.kind;
        const reason = body.reason === undefined ? '' : text(body, 'reason', 2, 500).trim();
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'platform.updated',
          target: platform.key,
          metadata: { name: platform.name, kind: platform.kind, isActive: platform.isActive, reason },
          ip,
        });
        send(response, 200, platform);
        return true;
      }
    }

    // 12. موظفو المنصة (super_admin فقط عبر admin:staff)
    if (parts[0] === 'staff') {
      if (parts.length === 1 && method === 'GET') {
        requireAdmin(request, ['admin:staff']);
        const search = url.searchParams.get('search')?.trim().toLowerCase();
        const role = url.searchParams.get('role');
        const isActive = url.searchParams.get('isActive');
        if (role && !isPlatformRole(role)) throw invalid('role');
        const rows = staff.list()
          .map(staffView)
          .filter((row) => {
            if (role && row.role !== role) return false;
            if (isActive === 'true' && !row.isActive) return false;
            if (isActive === 'false' && row.isActive) return false;
            if (search && !`${row.name} ${row.email}`.toLowerCase().includes(search)) return false;
            return true;
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const { slice, meta } = paginate(rows, url);
        send(response, 200, slice, meta);
        return true;
      }
      if (parts.length === 2 && parts[1] === 'roles' && method === 'GET') {
        requireAdmin(request, ['admin:staff']);
        send(response, 200, Object.entries(PLATFORM_ROLES).map(([key, permissions]) => ({ key, permissions })));
        return true;
      }
      if (parts.length === 1 && method === 'POST') {
        const admin = requireAdmin(request, ['admin:staff']);
        const body = await readBody(request);
        const address = text(body, 'email').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw invalid('email');
        if (!isPlatformRole(body.role)) throw invalid('role');
        const created = await staff.add({
          name: text(body, 'name', 1, 100).trim(),
          email: address,
          password: text(body, 'password', 8, 128),
          role: body.role,
        });
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'staff.created',
          target: created.id,
          metadata: { email: created.email, role: created.role },
          ip,
        });
        send(response, 201, staffView(created));
        return true;
      }
      if (parts.length === 2 && parts[1] && method === 'PATCH') {
        const admin = requireAdmin(request, ['admin:staff']);
        const body = await readBody(request);
        const reason = reasonField(body);
        // لا يعدل الأدمن دوره أو تفعيله بنفسه حتى لا يُغلق المنصة على نفسها
        if (parts[1] === admin.id && (body.role !== undefined || body.isActive !== undefined)) {
          throw new HttpError(409, 'SELF_UPDATE');
        }
        const changes: { name?: string; role?: AdminAccount['role']; isActive?: boolean } = {};
        if (body.name !== undefined) changes.name = text(body, 'name', 1, 100).trim();
        if (body.role !== undefined) {
          if (!isPlatformRole(body.role)) throw invalid('role');
          changes.role = body.role;
        }
        if (body.isActive !== undefined) {
          if (typeof body.isActive !== 'boolean') throw invalid('isActive');
          changes.isActive = body.isActive;
        }
        const updated = await staff.update(parts[1], changes);
        state.recordAudit({
          actorType: 'platform_admin',
          actorId: admin.id,
          actorName: admin.name,
          action: 'staff.updated',
          target: updated.id,
          metadata: { name: updated.name, role: updated.role, isActive: updated.isActive, reason },
          ip,
        });
        send(response, 200, staffView(updated));
        return true;
      }
    }

    void parts;
    return false;
  }

  return { handle, isUnlimitedActive: () => unlimitedPlanActive };
}
