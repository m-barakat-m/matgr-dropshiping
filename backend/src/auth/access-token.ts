import { createHmac, timingSafeEqual } from 'node:crypto';

export type Principal =
  | { kind: 'merchant'; subjectId: string }
  | { kind: 'admin'; subjectId: string; epoch?: number }
  | { kind: 'customer'; subjectId: string; storeId: string };

const TTL_SECONDS = 15 * 60;
const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
const HEADER = encode({ alg: 'HS256', typ: 'JWT' });
const sign = (data: string, secret: string): Buffer => createHmac('sha256', secret).update(data).digest();

export function issueAccessToken(principal: Principal, secret: string, now = Date.now(), ttlSeconds = TTL_SECONDS): string {
  const exp = Math.floor(now / 1000) + ttlSeconds;
  const data = `${HEADER}.${encode({ ...principal, exp })}`;
  return `${data}.${sign(data, secret).toString('base64url')}`;
}

/** ترجع null لأي رمز غير صالح. الترويسة ثابتة فلا يُقبل تغيير الخوارزمية */
export function verifyAccessToken(token: string, secret: string, now = Date.now()): Principal | null {
  const [header, payload, signature, extra] = token.split('.');
  if (header !== HEADER || !payload || !signature || extra !== undefined) return null;
  const expected = sign(`${header}.${payload}`, secret);
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const { exp, ...principal } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Principal & { exp: number };
  return exp * 1000 > now ? principal : null;
}

/** حساب العميل خاص بمتجر واحد */
export const isCustomerOfStore = (principal: Principal, storeId: string): boolean =>
  principal.kind === 'customer' && principal.storeId === storeId;
