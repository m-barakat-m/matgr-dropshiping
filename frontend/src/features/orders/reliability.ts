/** سجل العميل من طلباته السابقة في المتجر نفسه، دون الطلب الحالي */
export interface CustomerHistory {
  confirmed: number;
  /** تعذر تأكيده أو ألغاه العميل قبل الشحن */
  unconfirmed: number;
  received: number;
  /** رفض الاستلام أو لم يستلم بعد الشحن */
  refused: number;
}

export type ReliabilityLevel = "new" | "good" | "medium" | "risk";

export const DOTS = 5;
/** أقل عدد طلبات لكل نقطة: 1-5 نقطة، ثم 6-10، و11-20، و21-50، و51 فأكثر */
export const tiers = [1, 6, 11, 21, 51] as const;
/** الاستلام أثقل من التأكيد لأن رفضه يكلف شحناً */
export const weights = { received: 0.65, confirmed: 0.35 } as const;
export const thresholds = { good: 80, medium: 50 } as const;

const rate = (part: number, rest: number) => (part + rest === 0 ? undefined : (part / (part + rest)) * 100);

export function reliability({ confirmed, unconfirmed, received, refused }: CustomerHistory) {
  const orders = Math.max(confirmed + unconfirmed, received + refused);
  const dots = tiers.filter((minimum) => orders >= minimum).length;
  const rates = [
    { value: rate(confirmed, unconfirmed), weight: weights.confirmed },
    { value: rate(received, refused), weight: weights.received },
  ].flatMap((item) => (item.value === undefined ? [] : [{ value: item.value, weight: item.weight }]));
  const weight = rates.reduce((sum, item) => sum + item.weight, 0);
  const score = weight ? Math.round(rates.reduce((sum, item) => sum + item.value * item.weight, 0) / weight) : undefined;
  const level: ReliabilityLevel =
    score === undefined ? "new" : score >= thresholds.good ? "good" : score >= thresholds.medium ? "medium" : "risk";
  return { level, score, orders, dots };
}
