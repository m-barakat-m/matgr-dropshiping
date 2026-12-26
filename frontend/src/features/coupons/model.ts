/** الحقول كما في جدول coupons (migration 18) إلى أن تُوثق العقود */
export interface Coupon {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  /** null بلا حد */
  maxUses: number | null;
  usedCount: number;
  /** YYYY-MM-DD أو null */
  endsAt: string | null;
  isActive: boolean;
}

export interface CouponDraft {
  code: string;
  type: Coupon["type"];
  value: string;
  minSubtotal: string;
  maxUses: string;
  endsAt: string;
}

export const emptyDraft: CouponDraft = { code: "", type: "percent", value: "", minSubtotal: "", maxUses: "", endsAt: "" };

const money = /^\d{1,9}(\.\d{1,3})?$/;

export function invalidFields(draft: CouponDraft, existing: Coupon[], today: string): (keyof CouponDraft)[] {
  const code = draft.code.trim().toUpperCase();
  const value = Number(draft.value);
  const checks: [keyof CouponDraft, boolean][] = [
    ["code", !/^[A-Z0-9_-]{3,30}$/.test(code) || existing.some((coupon) => coupon.code.toUpperCase() === code)],
    ["value", !money.test(draft.value) || value <= 0 || (draft.type === "percent" && value > 100)],
    ["minSubtotal", draft.minSubtotal !== "" && !money.test(draft.minSubtotal)],
    ["maxUses", draft.maxUses !== "" && !/^[1-9]\d{0,8}$/.test(draft.maxUses)],
    ["endsAt", draft.endsAt !== "" && draft.endsAt < today],
  ];
  return checks.filter(([, bad]) => bad).map(([field]) => field);
}

export type CouponStatus = "active" | "stopped" | "expired" | "usedUp";

export function couponStatus(coupon: Coupon, today: string): CouponStatus {
  if (!coupon.isActive) return "stopped";
  if (coupon.endsAt && coupon.endsAt < today) return "expired";
  return coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses ? "usedUp" : "active";
}
