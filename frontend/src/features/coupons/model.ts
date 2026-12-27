/** docs/02 | Coupons */
export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  /** null بلا حد */
  maxUses: number | null;
  maxUsesPerPhone: number | null;
  usedCount: number;
  startsAt: string | null;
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
  maxUsesPerPhone: string;
  startsAt: string;
  endsAt: string;
}

export const emptyDraft: CouponDraft = { code: "", type: "percent", value: "", minSubtotal: "", maxUses: "", maxUsesPerPhone: "", startsAt: "", endsAt: "" };

const count = /^[1-9]\d{0,8}$/;
const money = /^\d{1,9}(\.\d{1,3})?$/;

export function invalidFields(draft: CouponDraft, existing: Coupon[], today: string): (keyof CouponDraft)[] {
  const code = draft.code.trim().toUpperCase();
  const value = Number(draft.value);
  const checks: [keyof CouponDraft, boolean][] = [
    ["code", !/^[A-Z0-9_-]{3,30}$/.test(code) || existing.some((coupon) => coupon.code.toUpperCase() === code)],
    ["value", !money.test(draft.value) || value <= 0 || (draft.type === "percent" && value > 100)],
    ["minSubtotal", draft.minSubtotal !== "" && !money.test(draft.minSubtotal)],
    ["maxUses", draft.maxUses !== "" && !count.test(draft.maxUses)],
    ["maxUsesPerPhone", draft.maxUsesPerPhone !== "" && !count.test(draft.maxUsesPerPhone)],
    ["endsAt", draft.endsAt !== "" && (draft.endsAt < today || draft.endsAt < draft.startsAt)],
  ];
  return checks.filter(([, bad]) => bad).map(([field]) => field);
}

export type CouponStatus = "active" | "stopped" | "scheduled" | "expired" | "usedUp";

export function couponStatus(coupon: Coupon, today: string): CouponStatus {
  if (!coupon.isActive) return "stopped";
  if (coupon.endsAt && coupon.endsAt < today) return "expired";
  if (coupon.startsAt && coupon.startsAt > today) return "scheduled";
  return coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses ? "usedUp" : "active";
}

export type CouponBody = Omit<Coupon, "id" | "usedCount">;

export const toBody = (draft: CouponDraft): CouponBody => ({
  code: draft.code.trim().toUpperCase(),
  type: draft.type,
  value: Number(draft.value),
  minSubtotal: Number(draft.minSubtotal || 0),
  maxUses: draft.maxUses ? Number(draft.maxUses) : null,
  maxUsesPerPhone: draft.maxUsesPerPhone ? Number(draft.maxUsesPerPhone) : null,
  startsAt: draft.startsAt || null,
  endsAt: draft.endsAt || null,
  isActive: true,
});
