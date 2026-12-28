import { createHash, createHmac } from 'node:crypto';

export interface R2Config {
  accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string; publicUrl: string;
  /** للمستندات غير العامة كالإيصالات */
  privateBucket?: string;
}

/** يقرأ الإعدادات من البيئة. undefined إن نقص أي منها */
export function r2FromEnv(env: Record<string, string | undefined>): R2Config | undefined {
  const { R2_ACCOUNT_ID: accountId, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_BUCKET: bucket, R2_PUBLIC_URL: publicUrl } = env;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return undefined;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl: publicUrl.replace(/\/+$/, ''),
    privateBucket: env.R2_PRIVATE_BUCKET };
}

const encode = (value: string) =>
  encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
export const encodeKey = (key: string): string => key.split('/').map(encode).join('/');
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest();

interface Request {
  method: 'GET' | 'PUT' | 'DELETE'; host: string; path: string; region: string;
  accessKeyId: string; secretAccessKey: string; expires: number; now: Date;
  headers?: Record<string, string>;
}

/** رابط موقع مسبقاً (AWS Signature V4) */
export function presign({ method, host, path, region, accessKeyId, secretAccessKey, expires, now, headers = {} }: Request): string {
  const date = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const scope = `${date.slice(0, 8)}/${region}/s3/aws4_request`;
  const signed = Object.entries({ ...headers, host }).map(([k, v]) => [k.toLowerCase(), v.trim()] as const)
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const names = signed.map(([k]) => k).join(';');
  const query = Object.entries({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${accessKeyId}/${scope}`,
    'X-Amz-Date': date, 'X-Amz-Expires': String(expires), 'X-Amz-SignedHeaders': names,
  }).map(([k, v]) => `${encode(k)}=${encode(v)}`).sort().join('&');
  const canonical = [method, path, query, signed.map(([k, v]) => `${k}:${v}\n`).join(''), names, 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', date, scope, createHash('sha256').update(canonical).digest('hex')].join('\n');
  const key = [date.slice(0, 8), region, 's3', 'aws4_request'].reduce<string | Buffer>(hmac, `AWS4${secretAccessKey}`);
  return `https://${host}${path}?${query}&X-Amz-Signature=${hmac(key, toSign).toString('hex')}`;
}

export function r2Url(config: R2Config, method: Request['method'], key: string, headers?: Record<string, string>): string {
  return presign({ method, host: `${config.accountId}.r2.cloudflarestorage.com`,
    path: `/${config.bucket}/${encodeKey(key)}`, region: 'auto', accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey, expires: 600, now: new Date(), headers });
}
