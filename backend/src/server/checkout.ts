import { createHash } from 'node:crypto';
import { normalizePhone } from '../orders/tracking.ts';
import type { loadGeo } from '../geo/geo.ts';
import { resolvePrice, type Option, type Variant } from '../products/pricing.ts';
import { HttpError, invalid, text, type Body } from './http.ts';
import type { NewOrder } from './store-routes.ts';

interface Product {
  id: string; name: Record<string, string>; basePrice: string; isActive: boolean;
  options: Option[]; variants: (Variant & { id: string })[]; stock: number | null;
}

interface Dependencies {
  geo: ReturnType<typeof loadGeo>;
  productsOf: (storeId: string) => readonly Product[];
  shippingPrice: (storeId: string, governorateId: string) => string | null;
  quoteCoupon: (storeId: string, code: string, subtotal: number, phone: string) => { discount: number; redeem: () => () => void };
  addOrder: (storeId: string, order: NewOrder) => number;
}

const isObject = (v: unknown): v is Body => typeof v === 'object' && v !== null && !Array.isArray(v);
/** ثلاث خانات عشرية كأعداد صحيحة */
const minor = (value: string) => Math.round(Number(value) * 1000);
const major = (value: number) => (value / 1000).toFixed(2);

export function createCheckout(deps: Dependencies) {
  const placed = new Map<string, { hash: string; result: object }>();

  return function checkout(store: { id: string; currency: string }, body: Body, customerId: string | undefined) {
    const key = `${store.id}:${text(body, 'idempotencyKey', 8, 100)}`;
    const hash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
    const previous = placed.get(key);
    if (previous) {
      if (previous.hash !== hash) throw new HttpError(409, 'IDEMPOTENCY_CONFLICT');
      return previous.result;
    }

    const { customer, shippingAddress: address, items } = body;
    if (!isObject(customer)) throw invalid('customer');
    if (!isObject(address)) throw invalid('shippingAddress');
    if (!Array.isArray(items) || !items.length || items.length > 50) throw invalid('items');
    const name = text(customer, 'name', 2, 100).trim();
    const phone = normalizePhone(text(customer, 'phone', 8, 20));
    if (!/^\+\d{8,15}$/.test(phone)) throw invalid('phone');

    const governorateId = text(address, 'governorateId');
    const cityId = text(address, 'cityId');
    const city = deps.geo.cities(governorateId).find((c) => c.id === cityId);
    const location = deps.geo.locate(governorateId);
    if (!city || !location) throw invalid('shippingAddress');
    const notes = address.notes === undefined || address.notes === '' ? undefined : text(address, 'notes', 1, 500);
    const street = text(address, 'street', 3, 200);

    // كل ما يلي متزامن، فلا يتداخل طلبان على آخر قطعة
    const products = deps.productsOf(store.id);
    const wanted = new Map<object, number>();
    const short: { field: string; code: string }[] = [];
    const lines = items.map((item, index) => {
      if (!isObject(item) || !Number.isInteger(item.quantity) || (item.quantity as number) < 1
        || (item.quantity as number) > 100) throw invalid(`items.${index}`);
      const quantity = item.quantity as number;
      const product = products.find((p) => p.id === item.productId && p.isActive);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || (product.variants.length ? !variant : item.variantId !== undefined)) throw invalid(`items.${index}`);
      const holder: { stock: number | null } = variant ?? product;
      const total = (wanted.get(holder) ?? 0) + quantity;
      wanted.set(holder, total);
      if (total > (holder.stock ?? 0)) short.push({ field: `items.${index}`, code: 'OUT_OF_STOCK' });
      const unitPrice = variant ? resolvePrice(product.basePrice, product.options, variant) : product.basePrice;
      return { holder: holder as { stock: number }, productId: product.id, variantId: variant?.id ?? null,
        name: product.name, quantity, unitPrice };
    });
    if (short.length) throw new HttpError(409, 'OUT_OF_STOCK', short);

    const fee = deps.shippingPrice(store.id, governorateId);
    if (fee === null) throw new HttpError(422, 'SHIPPING_UNAVAILABLE');
    const subtotal = lines.reduce((sum, line) => sum + minor(line.unitPrice) * line.quantity, 0);
    const coupon = body.couponCode === undefined || body.couponCode === ''
      ? null : deps.quoteCoupon(store.id, text(body, 'couponCode', 3, 30), subtotal, phone);
    const discount = coupon?.discount ?? 0;
    const total = major(subtotal + minor(fee) - discount);

    for (const line of lines) line.holder.stock -= line.quantity;
    const releaseCoupon = coupon?.redeem();
    const number = deps.addOrder(store.id, {
      customerName: name, customerPhone: phone, customerId, total, currency: store.currency,
      items: lines.map(({ holder: _, ...line }) => line),
      shippingAddress: { country: location.country.ar, governorate: location.governorate.ar, city: city.name.ar,
        street, ...(notes ? { notes } : {}) },
      restoreStock: () => { for (const line of lines) line.holder.stock += line.quantity; },
      releaseCoupon,
    });
    const result = { number, total, shippingFee: major(minor(fee)), discount: major(discount), currency: store.currency };
    placed.set(key, { hash, result });
    return result;
  };
}
