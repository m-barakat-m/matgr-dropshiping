import type { AdminStats } from "./types";

/** مبلغ غير سالب بحد أقصى منزلتين عشريتين */
export const isMoney = (value: string) => /^\d{1,9}(\.\d{1,2})?$/.test(value.trim());

/** أعمدة pricing_rules و plans كما يعيدها /admin/pricing */
export const pricingFields = [
  "freeOrdersPerMonth",
  "extraOrderPrice",
  "defaultCreditLimit",
  "unlimitedPriceUsd",
  "usdEgpRate",
  "referralPercent",
  "themeAuthorPercent",
] as const;

export type PricingField = (typeof pricingFields)[number];
export type PricingDraft = Record<PricingField, string>;

const decimal = (value: string, places: number) => new RegExp(`^\\d{1,9}(\\.\\d{1,${places}})?$`).test(value.trim());
const percent = (value: string) => decimal(value, 2) && Number(value) <= 100;

const rules: Record<PricingField, (value: string) => boolean> = {
  freeOrdersPerMonth: (value) => /^\d{1,7}$/.test(value.trim()),
  extraOrderPrice: (value) => decimal(value, 2),
  defaultCreditLimit: isMoney,
  unlimitedPriceUsd: (value) => decimal(value, 2) && Number(value) > 0,
  usdEgpRate: (value) => decimal(value, 4) && Number(value) > 0,
  referralPercent: percent,
  themeAuthorPercent: percent,
};

export const invalidPricing = (draft: PricingDraft) => pricingFields.filter((field) => !rules[field](draft[field]));

/** لا يُفتح رابط إيصال إلا إذا كان https */
export const safeReceipt = (url: string) => (url.startsWith("https://") ? url : undefined);

/** مبلغ موجب بمنزلتين عشريتين */
export const isPositiveMoney = (value: string) =>
  /^\d{1,9}(\.\d{1,2})?$/.test(value.trim()) && Number(value) > 0;

/** نص بطول مقبول */
export const textWithin = (value: string, min: number, max: number) => {
  const length = value.trim().length;
  return length >= min && length <= max;
};

/** أكواد تعني أن جلسة الأدمن انتهت فيلزم العودة لشاشة الدخول */
export const sessionCodes = ["UNAUTHENTICATED", "TOKEN_EXPIRED", "REFRESH_REUSED"];

/** نسبة النمو عن الفترة السابقة، أو null إن لم توجد بيانات للمقارنة */
export const growth = (current: number, previous: number): number | null =>
  previous > 0 ? ((current - previous) / previous) * 100 : null;

export const periods = ["today", "week", "month", "year"] as const;
export type AdminPeriod = (typeof periods)[number];

/** عنوان خانة في رسم التحليلات حسب شكل start من الخادم */
export function bucketLabel(start: string, period: AdminPeriod): string {
  if (period === "today") return `${start.slice(11, 13)}:00`;
  if (period === "year") return start.slice(0, 7);
  return start.slice(5, 10);
}

/** تحقق عام من بيانات نموذج: الحقول غير الصحيحة فقط */
export function invalidFields(draft: Record<string, string>, checks: Record<string, (value: string) => boolean>): string[] {
  return Object.keys(checks).filter((field) => !checks[field]!(draft[field] ?? ""));
}

/** مجموع حقل عددي في خانات الإحصائيات */
export const sum = (items: AdminStats["current"], field: "orders" | "sales" | "delivered" | "returned") =>
  items.reduce((total, item) => total + item[field], 0);

/** شارة التغير لبطاقة مؤشر، أو undefined إن لم توجد مقارنة */
export function changeOf(growthValue: number | null) {
  if (growthValue === null) return undefined;
  return { text: `${growthValue >= 0 ? "+" : ""}${growthValue.toFixed(1)}%`, good: growthValue >= 0 };
}
