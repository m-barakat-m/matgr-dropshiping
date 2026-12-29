import type { IncomingMessage, ServerResponse } from 'node:http';
import { createCipheriv, randomBytes, randomUUID } from 'node:crypto';
import type { Permission } from '../rbac/permissions.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

interface Field { key: string; secret: boolean; required: boolean }
const field = (key: string, secret: boolean, required = true): Field => ({ key, secret, required });

/** الحقول تُراجع من توثيق كل مزود قبل تنفيذ verify. Stripe لا يُعرض لمتجر مصري */
export const PROVIDERS = [
  { id: 'paymob', countries: ['EG'], fields: [field('secretKey', true), field('publicKey', false), field('apiKey', true),
    field('hmacSecret', true), field('integrationIdCard', false), field('integrationIdWallet', false, false)] },
  { id: 'kashier', countries: ['EG'], fields: [field('merchantId', false), field('paymentApiKey', true), field('secretKey', true)] },
  { id: 'fawry', countries: ['EG'], fields: [field('merchantCode', false), field('securityKey', true)] },
  { id: 'stripe', countries: ['AE'], fields: [field('secretKey', true), field('publicKey', false)] },
];

interface Key { version: number; key: Buffer }
interface Gateway { id: string; provider: string; mode: 'test' | 'live'; isActive: boolean; verifiedAt: string | null;
  values: Record<string, string> }
interface AuditEntry { id: string; createdAt: string; actorType: 'user' | 'platform_admin' | 'system'; actorId: string; actorName?: string; action: string; target: string; ip?: string }

interface AuditHooks {
  record: (entry: { storeId: string; actorType: 'user' | 'platform_admin' | 'system'; actorId: string; actorName: string; action: string; target: string; ip?: string }) => void;
  listForStore: (storeId: string) => AuditEntry[];
}

/** GATEWAY_KEYS بصيغة "1:<base64 32 بايت>,2:<...>" والأعلى إصداراً يُستخدم للتشفير */
export function parseGatewayKeys(value: string | undefined): Key {
  if (!value) return { version: 0, key: randomBytes(32) };
  const keys = value.split(',').map((entry) => {
    const [version = '', encoded = ''] = entry.trim().split(':');
    const key = Buffer.from(encoded, 'base64');
    if (!/^[1-9]\d*$/.test(version) || key.length !== 32) throw new Error('GATEWAY_KEYS غير صالح');
    return { version: Number(version), key };
  });
  return keys.reduce((latest, next) => (next.version > latest.version ? next : latest));
}

export function createSettingsRoutes(gatewayKeys: string | undefined, auditHooks?: AuditHooks, baseUrl = 'http://localhost:4000/v1') {
  const gateways = new Map<string, Gateway[]>();
  const audit = new Map<string, AuditEntry[]>();
  const current = parseGatewayKeys(gatewayKeys);

  const seal = (value: string) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', current.key, iv);
    const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return `${current.version}.${Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')}`;
  };

  function credentials(provider: string, body: Body, existing: Record<string, string>): Record<string, string> {
    const spec = PROVIDERS.find((p) => p.id === provider)!;
    const input = body.credentials ?? {};
    if (typeof input !== 'object' || input === null || Array.isArray(input)) throw invalid('credentials');
    const source = input as Body;
    if (Object.keys(source).some((k) => !spec.fields.some((f) => f.key === k))) throw invalid('credentials');
    const next = { ...existing };
    for (const { key, secret, required } of spec.fields) {
      if (source[key] !== undefined) {
        const value = text(source, key, 1, 500).trim();
        next[key] = secret ? seal(value) : value;
      }
      if (required && !next[key]) throw invalid(`credentials.${key}`);
    }
    return next;
  }

  const view = (storeId: string, { id, provider, mode, isActive, verifiedAt, values }: Gateway) => {
    const fields = PROVIDERS.find((p) => p.id === provider)!.fields;
    const configured = Object.fromEntries(fields.filter((f) => !f.secret && values[f.key]).map((f) => [f.key, values[f.key]]));
    const webhookUrl = `${baseUrl}/webhooks/payment/${storeId}/${provider}`;
    return { id, provider, mode, isActive, verifiedAt, configured, webhookUrl };
  };
  const mode = (value: unknown): Gateway['mode'] => {
    if (value !== 'test' && value !== 'live') throw invalid('mode');
    return value;
  };

  /** المستدعي تحقق من العضوية. ترجع false إن لم يطابق المسار */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, storeId: string,
    resource: string | undefined, path: string[], permissions: readonly Permission[], actorId: string,
  ): Promise<boolean> {
    const [id, action] = path;
    const method = request.method;
    const require = (permission: Permission) => {
      if (!permissions.includes(permission)) throw new HttpError(403, 'FORBIDDEN');
    };
    const log = audit.get(storeId) ?? [];
    audit.set(storeId, log);
    const record = (change: string, target: string) => {
      if (auditHooks) {
        auditHooks.record({ storeId, actorType: 'user', actorId, actorName: actorId, action: change, target });
      } else {
        log.push({ id: randomUUID(), actorType: 'user', actorId, action: change, target, createdAt: new Date().toISOString() });
      }
    };

    if (resource === 'audit-logs' && !id && method === 'GET') {
      require('audit:read');
      send(response, 200, auditHooks ? [...auditHooks.listForStore(storeId)].reverse() : [...log].reverse());
      return true;
    }
    if (resource !== 'payment-gateways') return false;
    const list = gateways.get(storeId) ?? [];
    gateways.set(storeId, list);
    const find = () => list.find((g) => g.id === id) ?? (() => { throw new HttpError(404, 'NOT_FOUND'); })();

    if (!id && method === 'GET') {
      require('gateways:read');
      send(response, 200, list.map((g) => view(storeId, g)));
    } else if (!id && method === 'POST') {
      require('gateways:manage');
      const body = await readBody(request);
      const provider = text(body, 'provider');
      if (!PROVIDERS.some((p) => p.id === provider)) throw invalid('provider');
      const gateway: Gateway = { id: randomUUID(), provider, mode: mode(body.mode ?? 'test'), isActive: false,
        verifiedAt: null, values: credentials(provider, body, {}) };
      // الفحص بعد قراءة الجسم حتى لا يمر طلبان متزامنان
      if (list.some((g) => g.provider === provider)) throw new HttpError(409, 'GATEWAY_EXISTS');
      list.push(gateway);
      record('gateway.created', gateway.id);
      send(response, 201, view(storeId, gateway));
    } else if (id && action === 'verify' && method === 'POST') {
      require('gateways:manage');
      find();
      // لم يُنفَّذ الاتصال بالمزودين بعد
      throw new HttpError(501, 'VERIFY_UNAVAILABLE');
    } else if (id && !action && method === 'PATCH') {
      require('gateways:manage');
      const body = await readBody(request);
      const gateway = find();
      const values = credentials(gateway.provider, body, gateway.values);
      const nextMode = body.mode === undefined ? gateway.mode : mode(body.mode);
      // تغيير المفاتيح أو الوضع يلغي التحقق والتفعيل
      const changed = body.credentials !== undefined || nextMode !== gateway.mode;
      const verifiedAt = changed ? null : gateway.verifiedAt;
      if (body.isActive !== undefined && typeof body.isActive !== 'boolean') throw invalid('isActive');
      if (body.isActive === true && !verifiedAt) throw new HttpError(409, 'NOT_VERIFIED');
      const isActive = verifiedAt ? (body.isActive as boolean | undefined) ?? gateway.isActive : false;
      Object.assign(gateway, { values, mode: nextMode, verifiedAt, isActive });
      record('gateway.updated', gateway.id);
      send(response, 200, view(storeId, gateway));
    } else if (id && !action && method === 'DELETE') {
      require('gateways:manage');
      list.splice(list.indexOf(find()), 1);
      record('gateway.deleted', id);
      send(response, 204);
    } else return false;
    return true;
  };
}
