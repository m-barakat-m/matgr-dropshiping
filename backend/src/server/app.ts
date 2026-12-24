import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { issueAccessToken, verifyAccessToken } from '../auth/access-token.ts';
import { memoryRefreshRepository } from '../auth/memory-refresh-repository.ts';
import { hashPassword, verifyPassword } from '../auth/password.ts';
import { RefreshError, RefreshTokenService } from '../auth/refresh-tokens.ts';
import { SYSTEM_ROLES } from '../rbac/permissions.ts';

/** خادم تطوير: البيانات في الذاكرة وتضيع عند إعادة التشغيل */
export interface AppOptions {
  webOrigin: string;
  secret: string;
  sendLink: (email: string, url: string) => void;
  demo?: { email: string; password: string };
}

interface User { id: string; name: string; email: string; locale: string; passwordHash: string; verified: boolean }
interface OneTimeToken { userId: string; purpose: 'verify' | 'reset'; expiresAt: number }
type Body = Record<string, unknown>;

class HttpError extends Error {
  readonly status: number;
  readonly details: { field: string; code: string }[];
  constructor(status: number, code: string, details: { field: string; code: string }[] = []) {
    super(code);
    this.status = status;
    this.details = details;
  }
}

const COOKIE = 'rt';
const HOUR = 60 * 60 * 1000;

function text(body: Body, field: string, min = 1, max = 254): string {
  const value = body[field];
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) {
    throw new HttpError(400, 'VALIDATION_ERROR', [{ field, code: 'INVALID' }]);
  }
  return value;
}

function email(body: Body): string {
  const value = text(body, 'email').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', [{ field: 'email', code: 'INVALID' }]);
  }
  return value;
}

async function readBody(request: IncomingMessage): Promise<Body> {
  let raw = '';
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 16_384) throw new HttpError(413, 'VALIDATION_ERROR');
  }
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Body;
  } catch { /* يعالج أدناه */ }
  throw new HttpError(400, 'VALIDATION_ERROR');
}

function send(response: ServerResponse, status: number, data?: unknown): void {
  if (data === undefined) {
    response.writeHead(status).end();
    return;
  }
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify({ success: true, data }));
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
  const stores = new Map<string, { id: string; name: string; subdomain: string }[]>();
  const sessions = new RefreshTokenService(memoryRefreshRepository());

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
    stores.set(user.id, [{ id: randomUUID(), name: 'Demo Store', subdomain: 'demo' }]);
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
    return user;
  }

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

  function limit(request: IncomingMessage, path: string): void {
    const key = `${request.socket.remoteAddress} ${path}`;
    const recent = (hits.get(key) ?? []).filter((at) => at > Date.now() - 60_000);
    if (recent.length >= 10) throw new HttpError(429, 'RATE_LIMITED');
    hits.set(key, [...recent, Date.now()]);
  }

  async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const action = `${request.method} ${url.pathname}`;
    if (request.method === 'POST') limit(request, url.pathname);

    switch (action) {
      case 'POST /v1/auth/register': {
        const body = await readBody(request);
        const locale = body.locale === 'en' ? 'en' : 'ar';
        const user = await addUser(text(body, 'name', 1, 100), email(body), text(body, 'password', 8, 128), locale, false);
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
        const owned = (stores.get(user.id) ?? []).map((store) => ({ ...store, roles: ['owner'], permissions: SYSTEM_ROLES.owner }));
        return send(response, 200, { user: publicUser(user), stores: owned });
      }
      case 'GET /v1/auth/google':
        response.writeHead(302, { Location: `${options.webOrigin}/login?error=OAUTH_FAILED` }).end();
        return;
      default:
        throw new HttpError(404, 'NOT_FOUND');
    }
  }

  return createServer((request, response) => {
    if (request.headers.origin === options.webOrigin) {
      response.setHeader('Access-Control-Allow-Origin', options.webOrigin);
      response.setHeader('Access-Control-Allow-Credentials', 'true');
      response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-CSRF');
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE');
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
