import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { Permission } from '../rbac/permissions.ts';
import { HttpError, invalid, readBody, send, type Body } from './http.ts';

export interface Category {
  id: string; parentId: string | null; slug: string; name: Record<string, string>; sortOrder: number;
}

interface Options {
  defaultLocaleOf: (storeId: string) => string;
  productsOf: (storeId: string) => readonly { categoryIds: string[] }[];
}

function names(value: unknown): Record<string, string> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid('name');
  return Object.fromEntries(Object.entries(value).flatMap(([locale, text]) => {
    if ((locale !== 'ar' && locale !== 'en') || typeof text !== 'string' || text.length > 100) throw invalid('name');
    return text.trim() ? [[locale, text.trim()]] : [];
  }));
}

export function createCategoryRoutes(options: Options) {
  const stores = new Map<string, Category[]>();

  function build(body: Body, current: Category, all: readonly Category[], defaultLocale: string): Category {
    const next = { ...current };
    if (body.name !== undefined) next.name = names(body.name);
    if (body.slug !== undefined) {
      if (typeof body.slug !== 'string' || !/^[\p{L}\p{N}-]{1,100}$/u.test(body.slug)) throw invalid('slug');
      next.slug = body.slug;
    }
    if (body.sortOrder !== undefined) {
      const order = body.sortOrder;
      if (!Number.isInteger(order) || (order as number) < 0 || (order as number) > 999_999) throw invalid('sortOrder');
      next.sortOrder = order as number;
    }
    if (body.parentId !== undefined) {
      if (body.parentId !== null && !all.some((c) => c.id === body.parentId)) throw invalid('parentId');
      next.parentId = body.parentId as string | null;
      // يمنع جعل التصنيف ابناً لنفسه أو لأحد أبنائه
      for (let id = next.parentId; id; id = all.find((c) => c.id === id)?.parentId ?? null) {
        if (id === current.id) throw invalid('parentId');
      }
    }
    if (!next.name[defaultLocale]) throw invalid('name');
    if (all.some((c) => c.id !== next.id && c.slug === next.slug)) throw new HttpError(409, 'SLUG_TAKEN');
    return next;
  }

  /** المستدعي تحقق من العضوية */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, storeId: string,
    path: string[], permissions: readonly Permission[],
  ): Promise<void> {
    const categories = stores.get(storeId) ?? [];
    stores.set(storeId, categories);
    const [id, extra] = path;
    const method = request.method;
    const require = (permission: Permission) => {
      if (!permissions.includes(permission)) throw new HttpError(403, 'FORBIDDEN');
    };
    const save = (body: Body, current: Category) => build(body, current, categories, options.defaultLocaleOf(storeId));

    if (!id && method === 'GET') {
      require('categories:read');
      return send(response, 200, [...categories].sort((a, b) => a.sortOrder - b.sortOrder));
    }
    if (!id && method === 'POST') {
      require('categories:create');
      const body = await readBody(request);
      const newId = randomUUID();
      const category = save(body, { id: newId, parentId: null, slug: newId.slice(0, 8), name: {}, sortOrder: 0 });
      categories.push(category);
      return send(response, 201, category);
    }
    if (!id || extra || (method !== 'PATCH' && method !== 'DELETE')) throw new HttpError(404, 'NOT_FOUND');
    require(method === 'PATCH' ? 'categories:update' : 'categories:delete');
    const body = method === 'PATCH' ? await readBody(request) : {};
    const category = categories.find((c) => c.id === id);
    if (!category) throw new HttpError(404, 'NOT_FOUND');
    if (method === 'PATCH') {
      Object.assign(category, save(body, category));
      return send(response, 200, category);
    }
    categories.splice(categories.indexOf(category), 1);
    for (const child of categories) if (child.parentId === id) child.parentId = null;
    for (const product of options.productsOf(storeId)) product.categoryIds = product.categoryIds.filter((c) => c !== id);
    return send(response, 204);
  };
}
