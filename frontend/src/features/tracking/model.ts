import type { Step } from "./api";

/** يقبل الأرقام العربية، ويرجع null لغير العدد الصحيح الموجب */
export function orderNumber(input: string): number | null {
  const digits = input.trim().replace(/^#/, "").replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  return /^[1-9]\d{0,8}$/.test(digits) ? Number(digits) : null;
}

/** حدود الخادم: من 8 إلى 20 حرفاً */
export const isPhone = (input: string) => input.trim().length >= 8 && input.trim().length <= 20;

/** هل يمتد الخط المضيء من هذه الخطوة إلى التالية */
export const isFilled = (steps: Step[], index: number) => {
  const next = steps[index + 1];
  return next !== undefined && next.state !== "upcoming";
};

/** حالات خارج خط السير، تُعرض منفصلة */
export const isStopped = (status: Step["status"]) => ["cancelled", "returned", "refunded"].includes(status);
