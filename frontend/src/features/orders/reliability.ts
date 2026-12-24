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

const percent = (part: number, rest: number) => (part + rest === 0 ? undefined : Math.round((part / (part + rest)) * 100));

/** المستوى يتبع أضعف النسبتين: 80% فأكثر جيد، و50% فأكثر متوسط */
export function reliability({ confirmed, unconfirmed, received, refused }: CustomerHistory) {
  const rates = [percent(confirmed, unconfirmed), percent(received, refused)].filter((rate) => rate !== undefined);
  const score = rates.length ? Math.min(...rates) : undefined;
  const level: ReliabilityLevel = score === undefined ? "new" : score >= 80 ? "good" : score >= 50 ? "medium" : "risk";
  return { level, score };
}
