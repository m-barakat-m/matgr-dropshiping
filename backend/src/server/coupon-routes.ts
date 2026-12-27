import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { HttpError, invalid, readBody, send, type Body } from './http.ts';

export interface Coupon {
  id: string; code: string; type: 'percent' | 'fixed'; value: number; minSubtotal: number;
  maxUses: number | null; maxUsesPerPhone: number | null; startsAt: string | null; endsAt: string | null;
  isActive: boolean; usedCount: number;
}

const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e9;
const limit = (v: unknown, field: string): number | null => {
  if (v === null || (Number.isInteger(v) && (v as number) > 0)) return v as number | null;
  throw invalid(field);
};
const day = (v: unknown, field: string): string | null => {
  if (v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)))) return v;
  throw invalid(field);
};
const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());

function build(body: Body, current: Coupon): Coupon {
  const next = { ...current };
  if (body.code !== undefined) {
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw invalid('code');
    next.code = code;
  }
  if (body.type !== undefined) {
    if (body.type !== 'percent' && body.type !== 'fixed') throw invalid('type');
    next.type = body.type;
  }
  if (body.value !== undefined) {
    if (!amount(body.value)) throw invalid('value');
    next.value = body.value;
  }
  if (body.minSubtotal !== undefined) {
    if (!amount(body.minSubtotal)) throw invalid('minSubtotal');
    next.minSubtotal = body.minSubtotal;
  }
  if (body.maxUses !== undefined) next.maxUses = limit(body.maxUses, 'maxUses');
  if (body.maxUsesPerPhone !== undefined) next.maxUsesPerPhone = limit(body.maxUsesPerPhone, 'maxUsesPerPhone');
  if (body.startsAt !== undefined) next.startsAt = day(body.startsAt, 'startsAt');
  if (body.endsAt !== undefined) next.endsAt = day(body.endsAt, 'endsAt');
  if (body.isActive !== undefined) next.isActive = body.isActive === true;
  if (!next.code) throw invalid('code');
  if (next.value <= 0 || (next.type === 'percent' && next.value > 100)) throw invalid('value');
  return next;
}

export function createCouponRoutes() {
  const stores = new Map<string, Coupon[]>();
  const redemptions = new Map<string, string[]>();
  const listOf = (storeId: string) => {
    const list = stores.get(storeId) ?? [];
    stores.set(storeId, list);
    return list;
  };

  /** subtotal والخصم بالملّيم. ترجع دالة لإعادة الاستخدام عند الإلغاء */
  function quote(storeId: string, code: string, subtotal: number, phone: string) {
    const coupon = listOf(storeId).find((c) => c.code === code.trim().toUpperCase());
    const today = cairoToday();
    const used = coupon ? redemptions.get(coupon.id) ?? [] : [];
    if (!coupon || !coupon.isActive || (coupon.startsAt && coupon.startsAt > today)
      || (coupon.endsAt && coupon.endsAt < today) || (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses)
      || (coupon.maxUsesPerPhone !== null && used.filter((p) => p === phone).length >= coupon.maxUsesPerPhone)
      || subtotal < Math.round(coupon.minSubtotal * 1000)) {
      throw new HttpError(409, 'COUPON_INVALID');
    }
    const discount = coupon.type === 'percent' ? Math.round(subtotal * coupon.value / 100)
      : Math.min(Math.round(coupon.value * 1000), subtotal);
    const redeem = () => {
      coupon.usedCount += 1;
      redemptions.set(coupon.id, [...used, phone]);
      return () => {
        const rows = redemptions.get(coupon.id) ?? [];
        const index = rows.indexOf(phone);
        if (index >= 0) rows.splice(index, 1);
        coupon.usedCount -= 1;
      };
    };
    return { discount, redeem };
  }

  /** المستدعي تحقق من العضوية وصلاحية coupons:manage */
  async function handle(request: IncomingMessage, response: ServerResponse, storeId: string, path: string[]): Promise<void> {
    const coupons = listOf(storeId);
    const [id, extra] = path;
    const method = request.method;
    const save = (body: Body, current: Coupon) => {
      const next = build(body, current);
      if (coupons.some((c) => c.id !== next.id && c.code === next.code)) throw new HttpError(409, 'COUPON_CODE_TAKEN');
      return next;
    };
    if (!id && method === 'GET') return send(response, 200, coupons);
    if (!id && method === 'POST') {
      const coupon = save(await readBody(request), { id: randomUUID(), code: '', type: 'percent', value: 0,
        minSubtotal: 0, maxUses: null, maxUsesPerPhone: null, startsAt: null, endsAt: null, isActive: true, usedCount: 0 });
      coupons.push(coupon);
      return send(response, 201, coupon);
    }
    const coupon = coupons.find((c) => c.id === id);
    if (!coupon || extra) throw new HttpError(404, 'NOT_FOUND');
    if (method === 'PATCH') {
      // يعدَّل الكائن نفسه حتى تبقى دوال إعادة الاستخدام صحيحة
      Object.assign(coupon, save(await readBody(request), coupon));
      return send(response, 200, coupon);
    }
    if (method === 'DELETE') {
      coupons.splice(coupons.indexOf(coupon), 1);
      return send(response, 204);
    }
    throw new HttpError(404, 'NOT_FOUND');
  }

  return { handle, quote };
}
