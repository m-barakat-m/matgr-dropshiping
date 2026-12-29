import { request } from "@/lib/api";
import { add, emptyTotals, previousRange, series, split, sum, type Bucket, type Period, type Totals } from "./model";
import { customerShares, governorateShares, paymentShares, productShares, sampleHour, sampleNow, statusShares } from "./sample";

type Name = string | { ar: string; en: string };

export interface Report {
  period: Period;
  buckets: Bucket[];
  now: Totals;
  before: Totals;
  /** مدى الفترة السابقة، و to غير داخلة فيه */
  range: { from: Date; to: Date };
  statuses: { status: string; value: number }[];
  products: { name: Name; value: number }[];
  governorates: { name: Name; value: number }[];
  payments: { method: string; value: number }[];
  customers: { kind: "new" | "returning"; value: number }[];
}

/** رد GET /stores/:storeId/analytics، وبدايات الخانات بتوقيت القاهرة */
export interface AnalyticsResponse {
  current: (Totals & { start: string })[];
  previous: (Totals & { start: string })[];
  statuses: { status: string; count: number }[];
  products: { name: Name; quantity: number }[];
  governorates: { name: Name; orders: number }[];
  paymentMethods: { method: string; orders: number }[];
  customers: { new: number; returning: number };
}

/** توقيت القاهرة الظاهر على الساعة، محفوظاً كأنه UTC لأن العرض كله بـ UTC */
const wall = (value: string) => {
  const [date = "", hour] = value.split(" ");
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, Number(hour?.slice(0, 2) ?? 0)));
};

export function cairoNow(date = new Date()) {
  return wall(new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" }).format(date));
}

export function fromResponse(data: AnalyticsResponse, period: Period, now: Date): Report {
  // اليوم: تُقارن الساعات المنقضية بمثلها من أمس
  const elapsed = period === "today" ? now.getUTCHours() + 1 : data.current.length;
  const buckets = data.current.slice(0, elapsed).map((item) => ({ ...item, start: wall(item.start) }));
  const previous = data.previous.slice(0, elapsed).map((item) => ({ ...item, start: wall(item.start) }));
  const from = previous[0]?.start ?? now;
  const last = previous.at(-1)?.start ?? now;
  const to = period === "year"
    ? new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1))
    : new Date(last.getTime() + (period === "today" ? 3_600_000 : 86_400_000));
  return {
    period,
    buckets,
    now: buckets.reduce(add, emptyTotals()),
    before: previous.reduce(add, emptyTotals()),
    range: { from, to },
    statuses: data.statuses.map((item) => ({ status: item.status, value: item.count })),
    products: data.products.map((item) => ({ name: item.name, value: item.quantity })).sort((a, b) => b.value - a.value).slice(0, 5),
    governorates: data.governorates.map((item) => ({ name: item.name, value: item.orders })).sort((a, b) => b.value - a.value).slice(0, 5),
    payments: data.paymentMethods.map((item) => ({ method: item.method, value: item.orders })),
    customers: [{ kind: "new", value: data.customers.new }, { kind: "returning", value: data.customers.returning }],
  };
}

export function sampleReport(period: Period): Report {
  const buckets = series(sampleHour, period, sampleNow);
  const range = previousRange(period, sampleNow);
  const now = buckets.reduce(add, emptyTotals());
  const counts = <T extends { share: number }>(items: readonly T[]) => {
    const values = split(now.orders, items.map((item) => item.share));
    return items.map((item, index) => ({ ...item, value: values[index] ?? 0 }));
  };
  return {
    period, buckets, range, now,
    before: sum(sampleHour, range.from, range.to),
    statuses: counts(statusShares),
    products: counts(productShares),
    governorates: counts(governorateShares),
    payments: counts(paymentShares),
    customers: counts(customerShares),
  };
}

/** المفتاح "معرف المتجر|الفترة" حتى يعاد التحميل عند تغير أيهما */
export async function loadReport(key: string): Promise<Report> {
  const [storeId, period] = key.split("|") as [string, Period];
  const data = await request<AnalyticsResponse>(`/stores/${storeId}/analytics?period=${period}`);
  return fromResponse(data, period, cairoNow());
}
