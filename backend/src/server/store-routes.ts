import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { PERMISSIONS, SYSTEM_ROLES, type Permission } from '../rbac/permissions.ts';
import { isValidCustomRole } from '../rbac/rbac.ts';
import {
  CANCEL_ACTORS, CANCEL_REASONS, STATUSES, canTransition, customerHistory, type OrderRecord, type Status,
} from '../orders/orders.ts';
import { normalizePhone, trackingSteps } from '../orders/tracking.ts';
import { summarize } from '../orders/stats.ts';
import { PERIODS, analytics, type Period } from '../orders/analytics.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

/** بيانات تطوير في الذاكرة */
export type NewOrder = Pick<OrderRecord, 'customerName' | 'customerPhone' | 'customerId' | 'total' | 'currency'
  | 'items' | 'shippingAddress' | 'restoreStock' | 'releaseCoupon'>;
interface Role { id: string; key: string; name: string; isSystem: boolean; permissions: readonly Permission[] }
interface StoreData { roles: Role[]; orders: OrderRecord[] }

function sampleOrders(): OrderRecord[] {
  const base = { currency: 'EGP', isLocked: false, customerName: 'Sara Ali', customerPhone: '+201000000001',
    confirmed: false, shipped: false, delivered: false, returned: false };
  const rows: Partial<OrderRecord>[] = [
    { status: 'delivered', confirmed: true, shipped: true, delivered: true },
    { status: 'returned', confirmed: true, shipped: true, returned: true },
    { status: 'cancelled', cancelledBy: 'merchant', cancelReason: 'unreachable' },
    { status: 'pending' },
    { status: 'pending', isLocked: true, customerName: 'Omar Said', customerPhone: '+201000000002' },
  ];
  return rows.map((row, index) => {
    const createdAt = new Date(Date.now() - (rows.length - index) * 86_400_000).toISOString();
    const times: OrderRecord['times'] = { pending: createdAt, [row.status!]: createdAt };
    if (row.confirmed) times.confirmed = createdAt;
    if (row.shipped) times.shipped = createdAt;
    return { ...base, ...row, status: row.status!, id: randomUUID(), number: index + 1,
      total: `${150 + index * 25}.00`, createdAt, updatedAt: createdAt, times };
  });
}

const cairoDay = (iso: string): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(iso));

function view(data: StoreData, order: OrderRecord) {
  const { id, number, status, isLocked, total, currency, createdAt } = order;
  const customer = isLocked ? null
    : { name: order.customerName, phone: order.customerPhone, history: customerHistory(data.orders, order) };
  return { id, number, status, isLocked, total, currency, itemsCount: order.items?.length ?? 1, createdAt, customer };
}

function trackingView({ number, status, total, currency, createdAt, updatedAt, times }: OrderRecord) {
  return { number, status, total, currency, createdAt, updatedAt, steps: trackingSteps(status, times) };
}

function permissionList(body: Body): Permission[] {
  const list = body.permissions;
  if (!Array.isArray(list) || !list.every((p): p is Permission => PERMISSIONS.includes(p as Permission))
    || !isValidCustomRole(list)) throw invalid('permissions');
  return [...new Set(list)];
}

export function createStoreRoutes(isRoleInUse: (storeId: string, roleId: string) => boolean) {
  const stores = new Map<string, StoreData>();

  function open(storeId: string, withSamples: boolean): void {
    const roles = Object.entries(SYSTEM_ROLES).map(([key, permissions]) =>
      ({ id: key, key, name: `roles.${key}`, isSystem: true, permissions }));
    stores.set(storeId, { roles, orders: withSamples ? sampleOrders() : [] });
  }

  const rolesOf = (storeId: string) => stores.get(storeId)?.roles ?? [];

  /** المستدعي تحقق من العضوية. ترجع false إن لم يطابق المسار */
  async function handle(
    request: IncomingMessage, response: ServerResponse, url: URL, storeId: string, permissions: readonly Permission[],
  ): Promise<boolean> {
    const data = stores.get(storeId)!;
    const [resource, id, sub] = url.pathname.split('/').slice(4);
    const method = request.method;
    const require = (permission: Permission) => {
      if (!permissions.includes(permission)) throw new HttpError(403, 'FORBIDDEN');
    };

    if (resource === 'roles' && !sub) {
      if (method === 'GET' && !id) {
        require('staff:read');
        send(response, 200, data.roles);
        return true;
      }
      if (method === 'POST' && !id) {
        require('roles:manage');
        const body = await readBody(request);
        const role = { id: randomUUID(), key: `custom_${randomUUID().slice(0, 8)}`, name: text(body, 'name', 1, 50),
          isSystem: false, permissions: permissionList(body) };
        data.roles.push(role);
        send(response, 201, role);
        return true;
      }
      if ((method === 'PATCH' || method === 'DELETE') && id) {
        require('roles:manage');
        const role = data.roles.find((r) => r.id === id);
        if (!role) throw new HttpError(404, 'NOT_FOUND');
        if (role.isSystem) throw new HttpError(403, 'FORBIDDEN');
        if (method === 'DELETE') {
          if (isRoleInUse(storeId, role.id)) throw new HttpError(409, 'ROLE_IN_USE');
          data.roles.splice(data.roles.indexOf(role), 1);
          send(response, 204);
          return true;
        }
        const body = await readBody(request);
        const name = body.name === undefined ? role.name : text(body, 'name', 1, 50);
        const next = body.permissions === undefined ? role.permissions : permissionList(body);
        Object.assign(role, { name, permissions: next });
        send(response, 200, role);
        return true;
      }
    }

    if (resource === 'analytics' && method === 'GET' && !id) {
      require('stats:read');
      const period = (url.searchParams.get('period') ?? 'week') as Period;
      if (!PERIODS.includes(period)) throw invalid('period');
      send(response, 200, analytics(data.orders, period));
      return true;
    }

    if (resource === 'stats' && method === 'GET' && !sub && (!id || id === 'export')) {
      require(id ? 'stats:export' : 'stats:read');
      const [from, to] = [url.searchParams.get('from'), url.searchParams.get('to')];
      for (const [field, value] of [['from', from], ['to', to]] as const) {
        if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid(field);
      }
      const found = data.orders.filter((o) => {
        const day = cairoDay(o.createdAt);
        return (!from || day >= from) && (!to || day <= to);
      });
      if (!id) {
        send(response, 200, summarize(found));
        return true;
      }
      const rows = found.map((o) => [o.number, cairoDay(o.createdAt), o.status, o.total, o.currency].join(','));
      response.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="orders.csv"' })
        .end(['number,date,status,total,currency', ...rows].join('\r\n'));
      return true;
    }

    if (resource === 'orders' && method === 'GET' && !id) {
      require('orders:read');
      const q = url.searchParams;
      const page = Math.max(1, Math.trunc(Number(q.get('page'))) || 1);
      const limit = Math.min(100, Math.max(1, Math.trunc(Number(q.get('limit'))) || 20));
      const search = q.get('search')?.toLowerCase();
      const [status, from, to] = [q.get('status'), q.get('from'), q.get('to')];
      const found = data.orders.filter((o) => {
        const day = cairoDay(o.createdAt);
        const haystack = o.isLocked ? `${o.number}` : `${o.number} ${o.customerName} ${o.customerPhone}`;
        return (!status || o.status === status) && (!from || day >= from) && (!to || day <= to)
          && (!search || haystack.toLowerCase().includes(search));
      });
      found.sort((a, b) => (q.get('sort') === 'createdAt' ? a.number - b.number : b.number - a.number));
      send(response, 200, found.slice((page - 1) * limit, page * limit).map((o) => view(data, o)),
        { page, limit, total: found.length, totalPages: Math.ceil(found.length / limit) });
      return true;
    }

    if (resource === 'orders' && method === 'GET' && id && !sub) {
      require('orders:read');
      const order = data.orders.find((o) => o.id === id);
      if (!order) throw new HttpError(404, 'NOT_FOUND');
      send(response, 200, {
        ...view(data, order),
        items: order.items ?? [{ productId: 'sample-product', variantId: null,
          name: { ar: 'منتج تجريبي', en: 'Sample product' }, quantity: 1, unitPrice: order.total }],
        shippingAddress: order.isLocked ? null
          : order.shippingAddress ?? { country: 'مصر', governorate: 'دمياط', city: 'دمياط', street: '1 شارع تجريبي' },
      });
      return true;
    }

    if (resource === 'orders' && method === 'PATCH' && id && sub === 'status') {
      require('orders:update_status');
      const order = data.orders.find((o) => o.id === id);
      if (!order) throw new HttpError(404, 'NOT_FOUND');
      if (order.isLocked) throw new HttpError(409, 'ORDER_LOCKED');
      const body = await readBody(request);
      const status = body.status as Status;
      if (!STATUSES.includes(status)) throw invalid('status');
      if (!canTransition(order.status, status)) throw new HttpError(409, 'INVALID_STATUS_TRANSITION');
      if (status === 'cancelled') {
        require('orders:cancel');
        const by = text(body, 'cancelledBy');
        const reason = text(body, 'cancelReason');
        if (!(CANCEL_ACTORS as readonly string[]).includes(by)) throw invalid('cancelledBy');
        if (!(CANCEL_REASONS as readonly string[]).includes(reason)) throw invalid('cancelReason');
        Object.assign(order, { cancelledBy: by, cancelReason: reason });
      }
      order.status = status;
      if (status === 'cancelled' || status === 'returned') {
        order.restoreStock?.();
        order.restoreStock = undefined;
      }
      if (status === 'cancelled') {
        order.releaseCoupon?.();
        order.releaseCoupon = undefined;
      }
      order.updatedAt = new Date().toISOString();
      order.times[status] = order.updatedAt;
      if (status === 'confirmed' || status === 'shipped' || status === 'delivered' || status === 'returned') {
        order[status] = true;
      }
      send(response, 200, view(data, order));
      return true;
    }
    return false;
  }

  /** تتبع عام: رقم الطلب والهاتف معاً، ولا يعيد بيانات العميل */
  function track(storeId: string, body: Body) {
    const number = Number(body.number);
    const phone = normalizePhone(text(body, 'phone', 8, 20));
    const order = stores.get(storeId)?.orders.find((o) => o.number === number && o.customerPhone === phone);
    if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND');
    return trackingView(order);
  }

  /** طلبات العميل المسجل، الأحدث أولاً */
  const ordersOf = (storeId: string, customerId: string, phone: string | undefined) =>
    (stores.get(storeId)?.orders ?? []).filter((o) => o.customerId === customerId || o.customerPhone === phone)
      .sort((a, b) => b.number - a.number).map((o) => ({ id: o.id, ...trackingView(o) }));

  function addOrder(storeId: string, order: NewOrder): number {
    const { orders } = stores.get(storeId)!;
    const number = orders.reduce((max, o) => Math.max(max, o.number), 0) + 1;
    const createdAt = new Date().toISOString();
    orders.push({ ...order, id: randomUUID(), number, status: 'pending', isLocked: false, confirmed: false,
      shipped: false, delivered: false, returned: false, createdAt, updatedAt: createdAt, times: { pending: createdAt } });
    return number;
  }

  /** الكمية المطلوبة لكل منتج من الطلبات غير الملغاة */
  function soldOf(storeId: string): Map<string, number> {
    const sold = new Map<string, number>();
    for (const order of stores.get(storeId)?.orders ?? []) {
      if (order.status === 'cancelled' || order.status === 'returned') continue;
      for (const item of order.items ?? []) sold.set(item.productId, (sold.get(item.productId) ?? 0) + item.quantity);
    }
    return sold;
  }

  function allOrders() {
    return [...stores.entries()].flatMap(([storeId, data]) => data.orders.map((order) => ({ storeId, order })));
  }

  function lockedCountOf(storeIds: ReadonlySet<string>): number {
    let count = 0;
    for (const [storeId, data] of stores.entries()) {
      if (!storeIds.has(storeId)) continue;
      for (const order of data.orders) {
        if (order.isLocked) count += 1;
      }
    }
    return count;
  }

  function unlockForMerchant(storeIds: ReadonlySet<string>, tryDebit: (amountMillis: number, orderId: string) => boolean): number {
    const candidates: OrderRecord[] = [];
    for (const [storeId, data] of stores.entries()) {
      if (!storeIds.has(storeId)) continue;
      for (const order of data.orders) {
        if (order.isLocked) candidates.push(order);
      }
    }
    candidates.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.number - b.number);
    let unlocked = 0;
    for (const order of candidates) {
      if (!tryDebit(order.id)) break;
      order.isLocked = false;
      unlocked += 1;
    }
    return unlocked;
  }

  return { soldOf, open, rolesOf, handle, track, ordersOf, addOrder, allOrders, lockedCountOf, unlockForMerchant };
}
