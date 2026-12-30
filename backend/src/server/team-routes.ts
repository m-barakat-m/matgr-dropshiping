import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import type { Permission } from '../rbac/permissions.ts';
import { canGrant } from '../rbac/rbac.ts';
import { isValidSubdomain } from '../tenancy/subdomain.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

export interface Account { id: string; name: string; email: string }
interface Role { id: string; key: string; permissions: readonly Permission[] }
interface Store {
  id: string; name: string; subdomain: string; defaultLocale: string; currency: string;
  status: 'active' | 'suspended';
  ownerUserId: string;
  createdAt: string;
  /** userId إلى معرفات الأدوار */
  members: Map<string, string[]>;
}
interface Invitation { id: string; storeId: string; token: string; email: string | null; roleIds: string[]; expiresAt: string }

interface Options {
  webOrigin: string;
  account: (userId: string) => Account | undefined;
  ensureMerchant?: (userId: string) => { id: string; name: string };
  openStore: (storeId: string, withSamples: boolean) => void;
  rolesOf: (storeId: string) => readonly Role[];
}

const locale = (value: string) => {
  if (value !== 'ar' && value !== 'en') throw invalid('defaultLocale');
  return value;
};
const currency = (value: string) => {
  if (!/^[A-Z]{3}$/.test(value)) throw invalid('currency');
  return value;
};
const info = ({ name, subdomain, defaultLocale, currency: code }: Store) =>
  ({ name, subdomain, defaultLocale, currency: code });

/** المتاجر والعضويات والدعوات (في الذاكرة للتطوير) */
export function createTeamRoutes(options: Options) {
  const stores = new Map<string, Store>();
  const invitations: Invitation[] = [];

  function add(
    ownerId: string,
    data: Omit<Store, 'id' | 'members' | 'status' | 'ownerUserId' | 'createdAt'>,
    withSamples = false,
  ): Store {
    if (!isValidSubdomain(data.subdomain)) throw invalid('subdomain');
    if (bySubdomain(data.subdomain)) throw new HttpError(409, 'SUBDOMAIN_TAKEN');
    options.ensureMerchant?.(ownerId);
    const store: Store = {
      ...data,
      id: randomUUID(),
      status: 'active',
      ownerUserId: ownerId,
      createdAt: new Date().toISOString(),
      members: new Map([[ownerId, ['owner']]]),
    };
    stores.set(store.id, store);
    options.openStore(store.id, withSamples);
    return store;
  }

  const bySubdomain = (subdomain: string) => [...stores.values()].find((s) => s.subdomain === subdomain);

  const rolesById = (storeId: string, ids: readonly string[]) =>
    options.rolesOf(storeId).filter((role) => ids.includes(role.id));

  const keys = (storeId: string, ids: readonly string[]) => rolesById(storeId, ids).map((role) => role.key);

  /** null لغير العضو */
  function permissionsOf(storeId: string, userId: string): Permission[] | null {
    const ids = stores.get(storeId)?.members.get(userId);
    return ids ? [...new Set(rolesById(storeId, ids).flatMap((role) => role.permissions))] : null;
  }

  const storesOf = (userId: string) => [...stores.values()].filter((s) => s.members.has(userId)).map((s) => ({
    id: s.id, name: s.name, subdomain: s.subdomain,
    roles: keys(s.id, s.members.get(userId)!), permissions: permissionsOf(s.id, userId)!,
  }));

  const isRoleInUse = (storeId: string, roleId: string) =>
    [...stores.get(storeId)!.members.values()].some((ids) => ids.includes(roleId))
    || invitations.some((i) => i.storeId === storeId && i.roleIds.includes(roleId));

  /** أدوار صالحة لا تتجاوز صلاحيات مانحها، ودور المالك للمالك فقط */
  function assignable(store: Store, actorId: string, body: Body): string[] {
    const ids = body.roleIds;
    if (!Array.isArray(ids) || ids.length === 0) throw invalid('roleIds');
    const roles = rolesById(store.id, ids as string[]);
    if (roles.length !== new Set(ids).size) throw invalid('roleIds');
    const actor = new Set(permissionsOf(store.id, actorId));
    const grantsOwner = roles.some((r) => r.key === 'owner') && !store.members.get(actorId)!.includes('owner');
    if (grantsOwner || !canGrant(actor, roles.flatMap((r) => r.permissions))) throw new HttpError(403, 'FORBIDDEN');
    return roles.map((r) => r.id);
  }

  /** لا يعدل أحد عضواً يملك ما ليس عنده، ولا يزول آخر مالك */
  function guardMember(store: Store, actorId: string, targetId: string, nextIds: string[]): void {
    const current = store.members.get(targetId);
    if (!current) throw new HttpError(404, 'NOT_FOUND');
    const actor = new Set(permissionsOf(store.id, actorId));
    const ownerProtected = current.includes('owner') && !store.members.get(actorId)!.includes('owner');
    if (ownerProtected || !canGrant(actor, permissionsOf(store.id, targetId)!)) throw new HttpError(403, 'FORBIDDEN');
    const owners = [...store.members.values()].filter((ids) => ids.includes('owner')).length;
    if (current.includes('owner') && !nextIds.includes('owner') && owners === 1) throw new HttpError(409, 'LAST_OWNER');
  }

  /** ترجع false إن لم يطابق المسار */
  async function handle(
    request: IncomingMessage, response: ServerResponse, url: URL, user: Account,
  ): Promise<boolean> {
    const method = request.method;
    const action = `${method} ${url.pathname}`;

    if (action === 'GET /v1/stores') {
      send(response, 200, storesOf(user.id));
      return true;
    }
    if (action === 'GET /v1/stores/check-subdomain') {
      const value = url.searchParams.get('subdomain') ?? '';
      send(response, 200, { available: isValidSubdomain(value) && !bySubdomain(value) });
      return true;
    }
    if (action === 'POST /v1/stores') {
      const body = await readBody(request);
      const store = add(user.id, {
        name: text(body, 'name', 1, 100), subdomain: text(body, 'subdomain', 3, 63),
        defaultLocale: locale(text(body, 'defaultLocale')), currency: currency(text(body, 'currency')),
      });
      send(response, 201, { store: { id: store.id, ...info(store) } });
      return true;
    }
    if (action === 'POST /v1/invitations/accept') {
      const token = text(await readBody(request), 'token');
      const index = invitations.findIndex((i) => i.token === token);
      const invitation = invitations[index];
      if (!invitation || Date.parse(invitation.expiresAt) < Date.now()
        || (invitation.email && invitation.email !== user.email)) {
        throw new HttpError(400, 'TOKEN_INVALID_OR_EXPIRED');
      }
      const store = stores.get(invitation.storeId)!;
      if (store.members.has(user.id)) throw new HttpError(409, 'ALREADY_MEMBER');
      store.members.set(user.id, invitation.roleIds);
      invitations.splice(index, 1);
      send(response, 200, { storeId: store.id, roles: keys(store.id, invitation.roleIds) });
      return true;
    }

    const match = /^\/v1\/stores\/([^/]+)(?:\/(staff|invitations)(?:\/([^/]+))?)?$/.exec(url.pathname);
    if (!match) return false;
    const [, storeId = '', resource, id] = match;
    const permissions = permissionsOf(storeId, user.id);
    if (!permissions) throw new HttpError(404, 'STORE_NOT_FOUND');
    const store = stores.get(storeId)!;
    const require = (permission: Permission) => {
      if (!permissions.includes(permission)) throw new HttpError(403, 'FORBIDDEN');
    };

    if (!resource && method === 'GET') {
      require('settings:read');
      send(response, 200, { store: info(store) });
    } else if (!resource && method === 'PATCH') {
      require('settings:update');
      const body = await readBody(request);
      const name = body.name === undefined ? store.name : text(body, 'name', 1, 100);
      const defaultLocale = body.defaultLocale === undefined ? store.defaultLocale : locale(text(body, 'defaultLocale'));
      const code = body.currency === undefined ? store.currency : currency(text(body, 'currency'));
      Object.assign(store, { name, defaultLocale, currency: code });
      send(response, 200, { store: info(store) });
    } else if (resource === 'staff' && !id && method === 'GET') {
      require('staff:read');
      send(response, 200, [...store.members].map(([userId, ids]) => {
        const member = options.account(userId)!;
        return { userId, name: member.name, email: member.email, roles: keys(storeId, ids) };
      }));
    } else if (resource === 'staff' && id === 'invite' && method === 'POST') {
      require('staff:invite');
      const body = await readBody(request);
      const address = body.email === undefined || body.email === '' ? null : text(body, 'email').trim().toLowerCase();
      if (address && [...store.members.keys()].some((m) => options.account(m)?.email === address)) {
        throw new HttpError(409, 'ALREADY_MEMBER');
      }
      const invitation = { id: randomUUID(), storeId, token: randomBytes(32).toString('base64url'), email: address,
        roleIds: assignable(store, user.id, body), expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString() };
      invitations.push(invitation);
      send(response, 201, { id: invitation.id, expiresAt: invitation.expiresAt,
        inviteUrl: `${options.webOrigin}/invitations/accept?token=${invitation.token}` });
    } else if (resource === 'staff' && id && method === 'PATCH') {
      require('staff:update');
      const next = assignable(store, user.id, await readBody(request));
      guardMember(store, user.id, id, next);
      store.members.set(id, next);
      send(response, 204);
    } else if (resource === 'staff' && id && method === 'DELETE') {
      require('staff:remove');
      guardMember(store, user.id, id, []);
      store.members.delete(id);
      send(response, 204);
    } else if (resource === 'invitations' && !id && method === 'GET') {
      require('staff:read');
      send(response, 200, invitations.filter((i) => i.storeId === storeId)
        .map((i) => ({ id: i.id, email: i.email, roles: keys(storeId, i.roleIds), expiresAt: i.expiresAt })));
    } else if (resource === 'invitations' && id && method === 'DELETE') {
      require('staff:invite');
      const index = invitations.findIndex((i) => i.id === id && i.storeId === storeId);
      if (index < 0) throw new HttpError(404, 'NOT_FOUND');
      invitations.splice(index, 1);
      send(response, 204);
    } else {
      return false;
    }
    return true;
  }

  const defaultLocaleOf = (storeId: string) => stores.get(storeId)!.defaultLocale;

  function setStatus(storeId: string, status: 'active' | 'suspended'): boolean {
    const store = stores.get(storeId);
    if (!store) return false;
    store.status = status;
    return true;
  }

  function allStores() {
    return [...stores.values()].map((s) => {
      const owner = options.account(s.ownerUserId);
      const merchant = options.ensureMerchant?.(s.ownerUserId);
      return {
        id: s.id,
        name: s.name,
        subdomain: s.subdomain,
        merchantId: merchant?.id ?? s.ownerUserId,
        ownerUserId: s.ownerUserId,
        merchant: merchant?.name ?? owner?.name ?? s.ownerUserId,
        status: s.status,
        currency: s.currency,
        defaultLocale: s.defaultLocale,
        createdAt: s.createdAt,
      };
    });
  }

  function storesOfMerchant(merchantId: string) {
    return allStores().filter((s) => s.merchantId === merchantId);
  }

  return { add, defaultLocaleOf, bySubdomain, permissionsOf, storesOf, isRoleInUse, setStatus, allStores, storesOfMerchant, handle };
}
