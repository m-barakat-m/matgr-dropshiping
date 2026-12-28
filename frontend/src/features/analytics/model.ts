/** التواريخ كلها بتوقيت UTC حتى يتطابق رسم الخادم والمتصفح */
export const periods = ["today", "week", "month", "year"] as const;
export type Period = (typeof periods)[number];

export interface Totals {
  orders: number;
  sales: number;
  delivered: number;
  returned: number;
}

export interface Bucket extends Totals {
  start: Date;
}

/** مبيعات ساعة واحدة تبدأ عند start */
export type HourSource = (start: Date) => Totals;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const emptyTotals = (): Totals => ({ orders: 0, sales: 0, delivered: 0, returned: 0 });

export function add(a: Totals, b: Totals): Totals {
  return {
    orders: a.orders + b.orders,
    sales: a.sales + b.sales,
    delivered: a.delivered + b.delivered,
    returned: a.returned + b.returned,
  };
}

const dayStart = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const monthStart = (date: Date, shift = 0) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + shift, 1));
const yearBefore = (date: Date) => {
  const copy = new Date(date);
  copy.setUTCFullYear(copy.getUTCFullYear() - 1);
  return copy;
};

/** بدايات أعمدة الفترة حتى now */
function starts(period: Period, now: Date): Date[] {
  if (period === "today") {
    const from = dayStart(now).getTime();
    return Array.from({ length: Math.ceil((now.getTime() - from) / HOUR) }, (_, i) => new Date(from + i * HOUR));
  }
  if (period === "year") return Array.from({ length: 12 }, (_, i) => monthStart(now, i - 11));
  const days = period === "week" ? 7 : 30;
  const last = dayStart(now).getTime();
  return Array.from({ length: days }, (_, i) => new Date(last - (days - 1 - i) * DAY));
}

/** الفترة السابقة المماثلة: نفس الطول وحتى نفس الساعة، حتى تكون المقارنة عادلة */
export function previousRange(period: Period, now: Date): { from: Date; to: Date } {
  const from = starts(period, now)[0] ?? dayStart(now);
  if (period === "year") return { from: yearBefore(from), to: yearBefore(now) };
  const span = { today: DAY, week: 7 * DAY, month: 30 * DAY }[period];
  return { from: new Date(from.getTime() - span), to: new Date(now.getTime() - span) };
}

export function sum(source: HourSource, from: Date, to: Date): Totals {
  let total = emptyTotals();
  for (let time = from.getTime(); time < to.getTime(); time += HOUR) total = add(total, source(new Date(time)));
  return total;
}

export function series(source: HourSource, period: Period, now: Date): Bucket[] {
  const list = starts(period, now);
  return list.map((start, index) => ({ start, ...sum(source, start, list[index + 1] ?? now) }));
}

export const average = ({ sales, orders }: Totals) => (orders ? sales / orders : 0);
/** null حين لا يوجد طلب مستلم أو مرتجع */
export const deliveryRate = ({ delivered, returned }: Totals) =>
  delivered + returned ? delivered / (delivered + returned) : null;

/** نسبة التغير، و undefined حين لا أساس للمقارنة */
export const change = (current: number, previous: number) =>
  previous ? (current - previous) / previous : undefined;

/** يوزع العدد على النسب بأعداد صحيحة مجموعها العدد نفسه */
export function split(total: number, shares: readonly number[]): number[] {
  const whole = shares.reduce((a, b) => a + b, 0);
  const exact = shares.map((share) => (total * share) / whole);
  const result = exact.map(Math.floor);
  const rest = total - result.reduce((a, b) => a + b, 0);
  exact
    .map((value, index) => ({ index, part: value - Math.floor(value) }))
    .sort((a, b) => b.part - a.part)
    .slice(0, rest)
    .forEach(({ index }) => (result[index] = (result[index] ?? 0) + 1));
  return result;
}
