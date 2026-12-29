import type { Permission } from '../rbac/permissions.ts';
import type { AdminStoreView } from './admin-routes.ts';
import type { requireAdminFn } from './admin-types.ts';

export type { AdminStoreView };
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { PlatformState } from '../admin/platform-state.ts';
import { HttpError, send } from './http.ts';

interface NotificationRoutesDeps {
  state: PlatformState;
  storesOfMerchant: (merchantId: string) => AdminStoreView[];
}

export function createNotificationRoutes(deps: NotificationRoutesDeps) {
  const { state, storesOfMerchant } = deps;

  /** إشعارات المتجر للتاجر وفريقه */
  async function handleStore(
    request: IncomingMessage,
    response: ServerResponse,
    url: URL,
    storeId: string,
    userId: string,
    rest: string[],
    permissions: readonly Permission[],
  ): Promise<boolean> {
    if (rest[0] !== 'notifications') return false;
    const method = request.method;

    if (rest.length === 1 && method === 'GET') {
      if (!permissions.includes('settings:read') && !permissions.includes('orders:read') && !permissions.includes('wallet:read')) {
        throw new HttpError(403, 'FORBIDDEN');
      }
      const unreadOnly = url.searchParams.get('unread') === 'true';
      const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page'))) || 1);
      const limit = Math.min(100, Math.max(1, Math.trunc(Number(url.searchParams.get('limit'))) || 20));
      const list = [...state.notifications]
        .reverse()
        .filter((n) => n.storeId === storeId && (n.userId === null || n.userId === userId))
        .filter((n) => !unreadOnly || n.readAt === null);
      const unreadCount = state.notifications.filter(
        (n) => n.storeId === storeId && (n.userId === null || n.userId === userId) && n.readAt === null,
      ).length;
      send(
        response,
        200,
        list.slice((page - 1) * limit, page * limit),
        { page, limit, total: list.length, totalPages: Math.ceil(list.length / limit), unreadCount },
      );
      return true;
    }

    if (rest.length === 2 && rest[1] === 'read-all' && method === 'POST') {
      const now = new Date().toISOString();
      let updated = 0;
      for (const n of state.notifications) {
        if (n.storeId === storeId && (n.userId === null || n.userId === userId) && n.readAt === null) {
          n.readAt = now;
          updated += 1;
        }
      }
      send(response, 200, { updated });
      return true;
    }

    if (rest.length === 3 && rest[1] && rest[2] === 'read' && method === 'PATCH') {
      const record = state.notifications.find(
        (n) => n.id === rest[1] && n.storeId === storeId && (n.userId === null || n.userId === userId),
      );
      if (!record) throw new HttpError(404, 'NOT_FOUND');
      record.readAt ??= new Date().toISOString();
      send(response, 200, record);
      return true;
    }

    return false;
  }

  /** إشعارات التاجر عبر كل متاجره */
  async function handleAccount(
    request: IncomingMessage,
    response: ServerResponse,
    url: URL,
    merchantId: string,
  ): Promise<boolean> {
    const storeIds = new Set(storesOfMerchant(merchantId).map((s) => s.id));
    if (request.method === 'GET' && url.pathname === '/v1/notifications') {
      const unreadOnly = url.searchParams.get('unread') === 'true';
      const list = [...state.notifications]
        .reverse()
        .filter((n) => storeIds.has(n.storeId))
        .filter((n) => !unreadOnly || n.readAt === null);
      send(response, 200, list);
      return true;
    }
    return false;
  }

  return { handleStore, handleAccount };
}
