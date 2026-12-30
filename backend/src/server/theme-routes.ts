import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { Permission } from '../rbac/permissions.ts';
import { encodeKey, r2Url, type R2Config } from '../storage/r2.ts';
import { parseTheme, ThemeError, type ThemeConfig } from '../themes/config.ts';
import { HttpError, invalid, readBody, send, text } from './http.ts';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 2 * 1024 * 1024;

interface StoreTheme { draft: ThemeConfig | null; published: ThemeConfig | null; publishedAt: string | null }

export function createThemeRoutes(config: R2Config | undefined) {
  const themes = new Map<string, StoreTheme>();
  const themeOf = (storeId: string): StoreTheme =>
    themes.get(storeId) ?? { draft: null, published: null, publishedAt: null };

  /** المستدعي تحقق من العضوية. ترجع false إن لم يطابق المسار */
  async function handle(
    request: IncomingMessage, response: ServerResponse, storeId: string, subdomain: string,
    path: string[], permissions: readonly Permission[],
  ): Promise<boolean> {
    const route = `${request.method} ${path.join('/')}`;
    if (!['GET ', 'PATCH ', 'POST publish', 'POST media/upload-url'].includes(route)) return false;
    if (!permissions.includes(route === 'GET ' ? 'themes:read' : 'themes:customize')) {
      throw new HttpError(403, 'FORBIDDEN');
    }

    if (route === 'PATCH ') {
      const body = await readBody(request);
      try {
        themes.set(storeId, { ...themeOf(storeId), draft: parseTheme(body) });
      } catch (error) {
        if (error instanceof ThemeError) throw invalid(error.field);
        throw error;
      }
    } else if (route === 'POST publish') {
      const current = themeOf(storeId);
      if (!current.draft) throw new HttpError(409, 'NO_DRAFT');
      themes.set(storeId, { ...current, published: current.draft, publishedAt: new Date().toISOString() });
    } else if (route === 'POST media/upload-url') {
      if (!config) throw new HttpError(503, 'UPLOADS_UNAVAILABLE');
      const body = await readBody(request);
      const kind = text(body, 'kind');
      if (kind !== 'logo' && kind !== 'banner' && kind !== 'social' && kind !== 'slider') throw invalid('kind');
      const contentType = text(body, 'contentType');
      const extension = TYPES[contentType];
      if (!extension) throw invalid('contentType');
      const size = body.size;
      if (!Number.isInteger(size) || (size as number) < 1 || (size as number) > MAX_BYTES) throw invalid('size');
      const key = `${subdomain}/theme/${kind}-${randomUUID()}.${extension}`;
      const uploadUrl = r2Url(config, 'PUT', key, { 'content-type': contentType, 'content-length': String(size) });
      send(response, 201, { uploadUrl, headers: { 'Content-Type': contentType },
        publicUrl: `${config.publicUrl}/${encodeKey(key)}` });
      return true;
    }
    send(response, 200, themeOf(storeId));
    return true;
  }

  function seedPublished(storeId: string, config: ThemeConfig): void {
    const now = new Date().toISOString();
    themes.set(storeId, { draft: config, published: config, publishedAt: now });
  }

  return { handle, published: (storeId: string) => themeOf(storeId).published, seedPublished };
}
