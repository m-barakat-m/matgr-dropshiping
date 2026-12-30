import type { IncomingMessage, ServerResponse } from 'node:http';
import { issueAccessToken, verifyAccessToken } from '../auth/access-token.ts';
import { memoryRefreshRepository } from '../auth/memory-refresh-repository.ts';
import { hashPassword, verifyPassword } from '../auth/password.ts';
import { RefreshTokenService } from '../auth/refresh-tokens.ts';
import {
  expandAdminPermissions,
  hasAnyAdminPermission,
  isPlatformRole,
  type AdminPermission,
  type PlatformRole,
} from '../rbac/admin-permissions.ts';
import { HttpError, readBody, send, text, type Body } from './http.ts';

export interface AdminSeed {
  email: string;
  password: string;
  name?: string;
  role?: PlatformRole;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  locale: string;
  role: PlatformRole;
  isActive: boolean;
  passwordHash: string;
  createdAt: string;
  /** يزيده الخروج من كل الأجهزة والتعطيل، فتبطل رموز الدخول الطويلة الصادرة قبله فوراً */
  epoch: number;
}

export interface AdminPrincipal {
  id: string;
  name: string;
  email: string;
  role: PlatformRole;
  permissions: AdminPermission[];
}

const ADMIN_COOKIE = 'matgr_admin_rt';
const ADMIN_COOKIE_PATH = '/v1/admin/auth';
// جلسة الأدمن 30 يوماً (قرار صاحب المشروع | 2026-12-30)، والتاجر والعميل يبقيان 15 دقيقة
const ADMIN_SESSION_SECONDS = 30 * 24 * 60 * 60;

const makeAdminCookie = (value: string, maxAge: number): string =>
  `${ADMIN_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=${ADMIN_COOKIE_PATH}; Max-Age=${maxAge}`;

export const readAdminCookie = (request: IncomingMessage): string | undefined =>
  request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE}=`))
    ?.slice(ADMIN_COOKIE.length + 1);

const publicAdmin = ({ id, name, email, locale, role }: AdminAccount) => ({
  id,
  name,
  email,
  locale,
  role,
  kind: 'admin' as const,
});

function normalizeEmail(body: Body): string {
  const value = text(body, 'email').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'email', code: 'INVALID' }]);
  }
  return value;
}

export function createAdminAuth(secret: string, seeds: readonly AdminSeed[]) {
  const admins = new Map<string, AdminAccount>();
  const sessions = new RefreshTokenService(memoryRefreshRepository());

  const byEmail = (value: string) => [...admins.values()].find((a) => a.email === value);

  async function addAdmin(seed: AdminSeed): Promise<AdminAccount> {
    const address = seed.email.trim().toLowerCase();
    if (byEmail(address)) throw new HttpError(409, 'EMAIL_TAKEN');
    // دور غير صالح خطأ إعداد صريح، ولا يتحول بصمت إلى super_admin
    if (seed.role !== undefined && !isPlatformRole(seed.role)) {
      throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'role', code: 'INVALID' }]);
    }
    if (typeof seed.password !== 'string' || seed.password.length < 8 || seed.password.length > 128) {
      throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'password', code: 'INVALID' }]);
    }
    const role: PlatformRole = seed.role ?? 'super_admin';
    const account: AdminAccount = {
      id: `adm_${Buffer.from(address).toString('hex').slice(0, 16)}`,
      name: seed.name ?? 'Platform Admin',
      email: address,
      locale: 'ar',
      role,
      isActive: true,
      passwordHash: await hashPassword(seed.password),
      createdAt: new Date().toISOString(),
      epoch: 0,
    };
    admins.set(account.id, account);
    return account;
  }

  const listAdmins = (): AdminAccount[] => [...admins.values()];

  async function updateAdmin(
    id: string,
    changes: { name?: string; role?: PlatformRole; isActive?: boolean },
  ): Promise<AdminAccount> {
    const account = admins.get(id);
    if (!account) throw new HttpError(404, 'NOT_FOUND');
    if (changes.role !== undefined && !isPlatformRole(changes.role)) {
      throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'role', code: 'INVALID' }]);
    }
    const losesSuper = account.role === 'super_admin' && account.isActive
      && ((changes.role !== undefined && changes.role !== 'super_admin') || changes.isActive === false);
    if (losesSuper && ![...admins.values()].some((a) => a.id !== id && a.role === 'super_admin' && a.isActive)) {
      throw new HttpError(409, 'LAST_SUPER_ADMIN');
    }
    if (changes.name !== undefined) account.name = changes.name;
    if (changes.role !== undefined) account.role = changes.role;
    if (changes.isActive !== undefined) {
      account.isActive = changes.isActive;
      if (!changes.isActive) {
        account.epoch += 1;
        await sessions.revokeAll(id);
      }
    }
    return account;
  }

  const ready = Promise.all(seeds.map((seed) => addAdmin(seed)));

  function toPrincipal(account: AdminAccount): AdminPrincipal {
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
      permissions: expandAdminPermissions(account.role),
    };
  }

  function startAdminSession(response: ServerResponse, account: AdminAccount, refreshToken: string): void {
    response.setHeader('Set-Cookie', makeAdminCookie(refreshToken, ADMIN_SESSION_SECONDS));
    const accessToken = issueAccessToken({ kind: 'admin', subjectId: account.id, epoch: account.epoch }, secret, Date.now(), ADMIN_SESSION_SECONDS);
    const principal = toPrincipal(account);
    send(response, 200, {
      accessToken,
      expiresIn: ADMIN_SESSION_SECONDS,
      user: publicAdmin(account),
      role: principal.role,
      permissions: principal.permissions,
    });
  }

  /** يتحقق أن الطلب يحمل رمز هوية أدمن منصة صالحاً */
  function authenticateAdmin(request: IncomingMessage): AdminPrincipal {
    const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const verified = verifyAccessToken(token, secret);
    if (!verified) {
      throw new HttpError(401, verifyAccessToken(token, secret, 0) ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED');
    }
    if (verified.kind !== 'admin') {
      throw new HttpError(403, 'FORBIDDEN');
    }
    const account = admins.get(verified.subjectId);
    if (!account || !account.isActive || verified.epoch !== account.epoch) {
      throw new HttpError(401, 'UNAUTHENTICATED');
    }
    return toPrincipal(account);
  }

  function requireAdmin(request: IncomingMessage, permissions: readonly AdminPermission[]): AdminPrincipal {
    const principal = authenticateAdmin(request);
    if (permissions.length > 0 && !hasAnyAdminPermission(principal.permissions, permissions)) {
      throw new HttpError(403, 'FORBIDDEN');
    }
    return principal;
  }

  async function handleAuth(
    request: IncomingMessage,
    response: ServerResponse,
    action: string,
    webOrigin: string,
  ): Promise<boolean> {
    await ready;
    switch (action) {
      case 'POST /v1/admin/auth/login': {
        const body = await readBody(request);
        const account = byEmail(normalizeEmail(body));
        const password = text(body, 'password', 1, 128);
        if (!account || !account.isActive || !(await verifyPassword(password, account.passwordHash))) {
          throw new HttpError(401, 'INVALID_CREDENTIALS');
        }
        startAdminSession(response, account, await sessions.issue(account.id));
        return true;
      }
      case 'POST /v1/admin/auth/refresh': {
        if (request.headers.origin !== webOrigin || request.headers['x-csrf'] !== '1') {
          throw new HttpError(403, 'CSRF_INVALID');
        }
        const next = await sessions.rotate(readAdminCookie(request) ?? '');
        const account = admins.get(next.subjectId);
        if (!account || !account.isActive) throw new HttpError(401, 'UNAUTHENTICATED');
        startAdminSession(response, account, next.token);
        return true;
      }
      case 'POST /v1/admin/auth/logout': {
        if (request.headers.origin !== webOrigin || request.headers['x-csrf'] !== '1') {
          throw new HttpError(403, 'CSRF_INVALID');
        }
        await sessions.revoke(readAdminCookie(request) ?? '');
        response.setHeader('Set-Cookie', makeAdminCookie('', 0));
        send(response, 204);
        return true;
      }
      case 'POST /v1/admin/auth/logout-all': {
        authenticateAdmin(request);
        const token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
        const verified = verifyAccessToken(token, secret)!;
        admins.get(verified.subjectId)!.epoch += 1;
        await sessions.revokeAll(verified.subjectId);
        response.setHeader('Set-Cookie', makeAdminCookie('', 0));
        send(response, 204);
        return true;
      }
      case 'GET /v1/admin/auth/me': {
        const principal = authenticateAdmin(request);
        const account = admins.get(principal.id)!;
        send(response, 200, {
          user: publicAdmin(account),
          role: principal.role,
          permissions: principal.permissions,
        });
        return true;
      }
      default:
        return false;
    }
  }

  const adminNameOf = (id: string): string => admins.get(id)?.name ?? id;

  return { ready, addAdmin, listAdmins, updateAdmin, authenticateAdmin, requireAdmin, handleAuth, adminNameOf };
}
