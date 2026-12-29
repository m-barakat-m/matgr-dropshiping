import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { encodeKey, r2Url, type R2Config } from '../storage/r2.ts';
import { HttpError, invalid, readBody, send, text } from './http.ts';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 8;

interface Product { id: string; name: Record<string, string>; images: string[] }

/** اسم مجلد آمن من اسم المنتج، مع جزء من المعرف لمنع التصادم */
export function productFolder(product: Pick<Product, 'id' | 'name'>): string {
  const name = (product.name.en || product.name.ar || 'product').toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${name || 'product'}-${product.id.slice(0, 8)}`;
}

export function createImageRoutes(config: R2Config | undefined, request_: typeof fetch = fetch) {
  /** المفاتيح الصادرة لكل منتج: لا يُقبل ربط مفتاح من غيرها */
  const issued = new Map<string, Set<string>>();

  /** المستدعي تحقق من العضوية وصلاحية products:update */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, subdomain: string, product: Product, action: string | undefined,
  ): Promise<void> {
    if (!config) throw new HttpError(503, 'UPLOADS_UNAVAILABLE');
    const urlOf = (key: string) => `${config.publicUrl}/${encodeKey(key)}`;
    const keys = issued.get(product.id) ?? new Set<string>();
    issued.set(product.id, keys);

    if (request.method === 'POST' && action === 'upload-url') {
      const body = await readBody(request);
      const contentType = text(body, 'contentType');
      const extension = TYPES[contentType];
      if (!extension) throw invalid('contentType');
      const size = body.size;
      if (!Number.isInteger(size) || (size as number) < 1 || (size as number) > MAX_BYTES) throw invalid('size');
      if (product.images.length >= MAX_IMAGES || keys.size >= 50) throw new HttpError(409, 'IMAGE_LIMIT');
      const key = `${subdomain}/${productFolder(product)}/${randomUUID()}.${extension}`;
      keys.add(key);
      // الحجم والنوع ضمن التوقيع فلا يقبل R2 غيرهما
      const uploadUrl = r2Url(config, 'PUT', key, { 'content-type': contentType, 'content-length': String(size) });
      return send(response, 201, { key, uploadUrl, headers: { 'Content-Type': contentType } });
    }

    if (request.method === 'POST' && action === undefined) {
      const key = text(await readBody(request), 'key', 1, 400);
      if (!keys.has(key)) throw invalid('key');
      if (!product.images.includes(urlOf(key))) {
        if (product.images.length >= MAX_IMAGES) throw new HttpError(409, 'IMAGE_LIMIT');
        product.images = [...product.images, urlOf(key)];
      }
      return send(response, 200, { images: product.images });
    }

    if (request.method === 'DELETE' && action === undefined) {
      const url = text(await readBody(request), 'url', 1, 2000);
      if (!product.images.includes(url)) throw new HttpError(404, 'NOT_FOUND');
      const key = decodeURIComponent(url.slice(config.publicUrl.length + 1));
      let deleted: Response;
      try {
        deleted = await request_(r2Url(config, 'DELETE', key), { method: 'DELETE' });
      } catch {
        throw new HttpError(502, 'STORAGE_ERROR');
      }
      if (!deleted.ok) throw new HttpError(502, 'STORAGE_ERROR');
      product.images = product.images.filter((image) => image !== url);
      return send(response, 200, { images: product.images });
    }
    throw new HttpError(404, 'NOT_FOUND');
  };
}
