import type { IncomingMessage, ServerResponse } from 'node:http';
import { createCipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Permission } from '../rbac/permissions.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

export const THEMES = [{ id: 'theme-1' }, { id: 'theme-2' }];
const FONTS = ['Tahoma', 'Noto Kufi Arabic'];
const PROVIDERS = ['stripe', 'paymob', 'fawry'];

interface Theme { themeId: string; font: string; primary: { light?: string; dark?: string } }
interface Gateway { id: string; provider: string; isActive: boolean; apiKey: string; apiSecret: string }

function primaryColors(value: unknown): Theme['primary'] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid('primary');
  return Object.fromEntries(Object.entries(value).map(([mode, color]) => {
    if ((mode !== 'light' && mode !== 'dark') || typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) {
      throw invalid('primary');
    }
    return [mode, color.toLowerCase()];
  }));
}

export function createSettingsRoutes(secret: string) {
  const themes = new Map<string, Theme>();
  const gateways = new Map<string, Gateway[]>();
  const key = createHash('sha256').update(`gateways:${secret}`).digest();
  /** AES-256-GCM: المفاتيح لا تُخزَّن نصاً ولا تُعاد */
  const seal = (value: string) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
  };
  const view = ({ id, provider, isActive }: Gateway) => ({ id, provider, isActive });
  const active = (body: Body, fallback: boolean) => {
    if (body.isActive === undefined) return fallback;
    if (typeof body.isActive !== 'boolean') throw invalid('isActive');
    return body.isActive;
  };

  /** المستدعي تحقق من العضوية. ترجع false إن لم يطابق المسار */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, storeId: string,
    resource: string | undefined, path: string[], permissions: readonly Permission[],
  ): Promise<boolean> {
    const [id, extra] = path;
    const method = request.method;
    const require = (permission: Permission) => {
      if (!permissions.includes(permission)) throw new HttpError(403, 'FORBIDDEN');
    };

    if (resource === 'theme' && !id && (method === 'GET' || method === 'PATCH')) {
      require(method === 'GET' ? 'themes:read' : 'themes:customize');
      const current = themes.get(storeId) ?? { themeId: 'theme-1', font: 'Tahoma', primary: {} };
      if (method === 'PATCH') {
        const body = await readBody(request);
        const next = { ...current };
        if (body.themeId !== undefined) {
          if (!THEMES.some((t) => t.id === body.themeId)) throw invalid('themeId');
          next.themeId = body.themeId as string;
        }
        if (body.font !== undefined) {
          if (!FONTS.includes(body.font as string)) throw invalid('font');
          next.font = body.font as string;
        }
        if (body.primary !== undefined) next.primary = primaryColors(body.primary);
        themes.set(storeId, next);
        send(response, 200, next);
      } else send(response, 200, current);
      return true;
    }

    if (resource !== 'payment-gateways' || extra) return false;
    const list = gateways.get(storeId) ?? [];
    gateways.set(storeId, list);
    if (!id && method === 'GET') {
      require('gateways:read');
      send(response, 200, list.map(view));
    } else if (!id && method === 'POST') {
      require('gateways:manage');
      const body = await readBody(request);
      const provider = text(body, 'provider');
      if (!PROVIDERS.includes(provider)) throw invalid('provider');
      const gateway = { id: randomUUID(), provider, isActive: active(body, false),
        apiKey: seal(text(body, 'apiKey', 8, 500)), apiSecret: seal(text(body, 'apiSecret', 8, 500)) };
      // الفحص بعد قراءة الجسم حتى لا يمر طلبان متزامنان
      if (list.some((g) => g.provider === provider)) throw new HttpError(409, 'GATEWAY_EXISTS');
      list.push(gateway);
      send(response, 201, view(gateway));
    } else if (id && (method === 'PATCH' || method === 'DELETE')) {
      require('gateways:manage');
      const body = method === 'PATCH' ? await readBody(request) : {};
      const gateway = list.find((g) => g.id === id);
      if (!gateway) throw new HttpError(404, 'NOT_FOUND');
      if (method === 'DELETE') {
        list.splice(list.indexOf(gateway), 1);
        send(response, 204);
      } else {
        const apiKey = body.apiKey === undefined ? gateway.apiKey : seal(text(body, 'apiKey', 8, 500));
        const apiSecret = body.apiSecret === undefined ? gateway.apiSecret : seal(text(body, 'apiSecret', 8, 500));
        Object.assign(gateway, { isActive: active(body, gateway.isActive), apiKey, apiSecret });
        send(response, 200, view(gateway));
      }
    } else return false;
    return true;
  };
}
