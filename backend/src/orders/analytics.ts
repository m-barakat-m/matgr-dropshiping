import type { OrderRecord } from './orders.ts';

export const PERIODS = ['today', 'week', 'month', 'year'] as const;
export type Period = (typeof PERIODS)[number];

const cairo = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });
/** "YYYY-MM-DD HH:mm" بتوقيت القاهرة */
const local = (date: Date) => cairo.format(date);
const lost = (o: OrderRecord) => ['cancelled', 'returned', 'refunded'].includes(o.status);
const money = (orders: readonly OrderRecord[]) =>
  orders.filter((o) => !lost(o)).reduce((sum, o) => sum + Math.round(Number(o.total) * 1000), 0) / 1000;

/** بدايات خانات الفترة. offset = 1 للفترة السابقة */
function buckets(period: Period, today: string, offset: number): string[] {
  const [year = 0, month = 1, day = 1] = today.split('-').map(Number);
  const shift = (days: number) => new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10);
  if (period === 'today') {
    return Array.from({ length: 24 }, (_, hour) => `${shift(offset)} ${String(hour).padStart(2, '0')}`);
  }
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, i) =>
      new Date(Date.UTC(year, month - 1 - (11 - i) - offset * 12, 1)).toISOString().slice(0, 7));
  }
  const length = period === 'week' ? 7 : 30;
  return Array.from({ length }, (_, i) => shift(length - 1 - i + offset * length));
}

function tally<T>(items: readonly T[], keyOf: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return [...groups];
}

export function analytics(orders: readonly OrderRecord[], period: Period, now = new Date()) {
  const today = local(now).slice(0, 10);
  const keyOf = (o: OrderRecord) =>
    local(new Date(o.createdAt)).slice(0, period === 'today' ? 13 : period === 'year' ? 7 : 10);
  const series = (offset: number) => buckets(period, today, offset).map((start) => {
    const found = orders.filter((o) => keyOf(o) === start);
    return { start, orders: found.length, sales: money(found),
      delivered: found.filter((o) => o.status === 'delivered').length,
      returned: found.filter((o) => o.status === 'returned').length };
  });
  const window = new Set(buckets(period, today, 0));
  const inside = orders.filter((o) => window.has(keyOf(o)));
  const first = buckets(period, today, 0)[0]!;
  const earlier = new Set(orders.filter((o) => keyOf(o) < first).map((o) => o.customerPhone));
  const phones = [...new Set(inside.map((o) => o.customerPhone))];
  const lines = inside.filter((o) => !lost(o)).flatMap((o) => o.items ?? []);

  return {
    period,
    current: series(0),
    previous: series(1),
    statuses: tally(inside, (o) => o.status).map(([status, found]) => ({ status, count: found.length })),
    products: tally(lines, (l) => l.productId).map(([productId, found]) => ({
      productId,
      name: found[0]!.name,
      quantity: found.reduce((sum, l) => sum + l.quantity, 0),
      sales: found.reduce((sum, l) => sum + Math.round(Number(l.unitPrice) * 1000) * l.quantity, 0) / 1000,
    })),
    governorates: tally(inside.filter((o) => o.shippingAddress), (o) => o.shippingAddress!.governorate)
      .map(([name, found]) => ({ name, orders: found.length })),
    paymentMethods: inside.length ? [{ method: 'cod', orders: inside.length }] : [],
    customers: {
      new: phones.filter((p) => !earlier.has(p)).length,
      returning: phones.filter((p) => earlier.has(p)).length,
    },
  };
}
