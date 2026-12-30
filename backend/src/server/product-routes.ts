import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { Permission } from '../rbac/permissions.ts';
import { resolvePrice, type Option, type Variant } from '../products/pricing.ts';
import { HttpError, invalid, readBody, send, type Body } from './http.ts';

type Localized = Record<string, string>;
interface Product {
  id: string; slug: string; name: Localized; description: Localized; basePrice: string;
  images: string[]; isActive: boolean; categoryIds: string[]; options: Option[];
  variants: (Variant & { id: string })[];
  /** للمنتج بلا متغيرات */
  stock: number | null;
}

const isObject = (value: unknown): value is Body => typeof value === 'object' && value !== null && !Array.isArray(value);

function money(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^\d{1,9}(\.\d{1,2})?$/.test(value) || Number(value) <= 0) throw invalid(field);
  return value;
}

function count(value: unknown, field: string): number {
  if (!Number.isInteger(value) || (value as number) < 0) throw invalid(field);
  return value as number;
}

function word(value: unknown, field: string, max = 100): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw invalid(field);
  return value.trim();
}

function localized(value: unknown, field: string): Localized {
  if (!isObject(value)) throw invalid(field);
  return Object.fromEntries(Object.entries(value).map(([locale, text]) => {
    if ((locale !== 'ar' && locale !== 'en') || typeof text !== 'string' || text.length > 5000) throw invalid(field);
    return [locale, text.trim()];
  }));
}

function list(value: unknown, field: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) throw invalid(field);
  return value;
}

function options(value: unknown): Option[] {
  return list(value, 'options', 3).map((option) => {
    if (!isObject(option)) throw invalid('options');
    const values = list(option.values, 'options', 50).map((item) => {
      if (!isObject(item)) throw invalid('options');
      const price = item.price === undefined ? {} : { price: money(item.price, 'options') };
      return { value: word(item.value, 'options'), ...price };
    });
    if (!values.length || new Set(values.map((v) => v.value)).size !== values.length) throw invalid('options');
    return { name: word(option.name, 'options'), values };
  });
}

function variants(
  value: unknown,
  available: readonly Option[],
  existing: readonly Product['variants'][number][] = [],
): Product['variants'] {
  const seen = new Set<string>();
  const existingByKey = new Map(existing.map((item) => [JSON.stringify(item.values), item.id]));
  return list(value, 'variants', 200).map((variant) => {
    if (!isObject(variant)) throw invalid('variants');
    const values = list(variant.values, 'variants', 3).map((v) => word(v, 'variants'));
    const known = values.length === available.length
      && values.every((v, i) => available[i]!.values.some((o) => o.value === v));
    const key = JSON.stringify(values);
    if (!available.length || !known || seen.has(key)) throw invalid('variants');
    seen.add(key);
    const price = variant.price === undefined ? {} : { price: money(variant.price, 'variants') };
    return { id: existingByKey.get(key) ?? randomUUID(), values, stock: count(variant.stock, 'variants'), ...price };
  });
}

/** يبني منتجاً كاملاً من الجسم فوق القيم الحالية */
function build(body: Body, current: Product, defaultLocale: string): Product {
  const pick = <T>(key: string, parse: (value: unknown) => T, fallback: T): T =>
    body[key] === undefined ? fallback : parse(body[key]);
  const nextOptions = pick('options', options, current.options);
  const next: Product = {
    ...current,
    name: pick('name', (v) => localized(v, 'name'), current.name),
    description: pick('description', (v) => localized(v, 'description'), current.description),
    basePrice: pick('basePrice', (v) => money(v, 'basePrice'), current.basePrice),
    slug: pick('slug', (v) => word(v, 'slug'), current.slug),
    isActive: pick('isActive', (v) => v === true, current.isActive),
    categoryIds: pick('categoryIds', (v) => list(v, 'categoryIds', 20).map((c) => word(c, 'categoryIds')), current.categoryIds),
    options: nextOptions,
    variants: pick('variants', (v) => variants(v, nextOptions, current.variants), current.variants),
    stock: pick('stock', (v) => count(v, 'stock'), current.stock),
  };
  if (!next.name[defaultLocale]) throw invalid('name');
  if (!next.basePrice) throw invalid('basePrice');
  if (body.options !== undefined && body.variants === undefined && current.variants.length) throw invalid('variants');
  if (next.variants.length) next.stock = null;
  return next;
}

const blank = (): Product => {
  const id = randomUUID();
  return { id, slug: id.slice(0, 8), name: {}, description: {}, basePrice: '', images: [], isActive: true,
    categoryIds: [], options: [], variants: [], stock: 0 };
};

/** السعر المحسوب يعود مع كل متغير */
export const view = (product: Product) => ({
  ...product,
  variants: product.variants.map((v) => ({ ...v, finalPrice: resolvePrice(product.basePrice, product.options, v) })),
});

export function createProductRoutes(defaultLocaleOf: (storeId: string) => string) {
  const stores = new Map<string, Product[]>();

  function open(storeId: string, withSamples: boolean): void {
    const sample = (en: string, ar: string, basePrice: string, stock: number) =>
      ({ ...blank(), name: { ar, en }, basePrice, stock });
    stores.set(storeId, withSamples
      ? [sample('Cotton T-Shirt', 'تيشيرت قطن', '250', 42), sample('Leather Wallet', 'محفظة جلد', '320', 3)] : []);
  }

  /** المستدعي تحقق من العضوية */
  async function handle(
    request: IncomingMessage, response: ServerResponse, url: URL, storeId: string,
    path: string[], permissions: readonly Permission[],
  ): Promise<void> {
    const products = stores.get(storeId) ?? [];
    const [id, extra] = path;
    const method = request.method;
    const require = (permission: Permission) => {
      if (!permissions.includes(permission)) throw new HttpError(403, 'FORBIDDEN');
    };
    const save = (body: Body, current: Product) => {
      const next = build(body, current, defaultLocaleOf(storeId));
      if (products.some((p) => p.id !== next.id && p.slug === next.slug)) throw new HttpError(409, 'SLUG_TAKEN');
      return next;
    };

    if (!id && method === 'GET') {
      require('products:read');
      const q = url.searchParams;
      const page = Math.max(1, Math.trunc(Number(q.get('page'))) || 1);
      const limit = Math.min(100, Math.max(1, Math.trunc(Number(q.get('limit'))) || 20));
      const search = q.get('search')?.toLowerCase();
      const found = products.filter((p) => !search || Object.values(p.name).join(' ').toLowerCase().includes(search));
      return send(response, 200, found.slice((page - 1) * limit, page * limit).map(view),
        { page, limit, total: found.length, totalPages: Math.ceil(found.length / limit) });
    }
    if (!id && method === 'POST') {
      require('products:create');
      const product = save(await readBody(request), blank());
      products.push(product);
      return send(response, 201, view(product));
    }
    const index = products.findIndex((p) => p.id === id);
    if (extra || !id) throw new HttpError(404, 'NOT_FOUND');
    if (method === 'GET') require('products:read');
    else if (method === 'PATCH') require('products:update');
    else if (method === 'DELETE') require('products:delete');
    if (index < 0) throw new HttpError(404, 'NOT_FOUND');
    if (method === 'GET') return send(response, 200, view(products[index]!));
    if (method === 'PATCH') {
      products[index] = save(await readBody(request), products[index]!);
      return send(response, 200, view(products[index]!));
    }
    if (method === 'DELETE') {
      products.splice(index, 1);
      return send(response, 204);
    }
    throw new HttpError(404, 'NOT_FOUND');
  }

  function seed(storeId: string, input: { slug: string; name: Localized; description: Localized; basePrice: string; stock: number; images?: string[] }): Product {
    const products = stores.get(storeId) ?? [];
    const product: Product = {
      id: randomUUID(),
      slug: input.slug,
      name: input.name,
      description: input.description,
      basePrice: input.basePrice,
      images: input.images ?? [],
      isActive: true,
      categoryIds: [],
      options: [],
      variants: [],
      stock: input.stock,
    };
    products.push(product);
    stores.set(storeId, products);
    return product;
  }

  const productsOf = (storeId: string) => stores.get(storeId) ?? [];

  return { open, handle, productsOf, seed };
}
