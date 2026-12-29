import type { Coupon } from "./model";

/** بيانات تجريبية لوضع المعاينة دون خادم */
export const sampleCoupons: Coupon[] = [
  { id: "c1", code: "WELCOME10", type: "percent", value: 10, minSubtotal: 0, maxUses: null, maxUsesPerPhone: null, startsAt: null, usedCount: 34, endsAt: null, isActive: true },
  { id: "c2", code: "SHOES50", type: "fixed", value: 50, minSubtotal: 500, maxUses: 100, maxUsesPerPhone: null, startsAt: null, usedCount: 100, endsAt: null, isActive: true },
  { id: "c3", code: "SUMMER", type: "percent", value: 20, minSubtotal: 300, maxUses: 200, maxUsesPerPhone: null, startsAt: null, usedCount: 58, endsAt: "2026-09-01", isActive: true },
];
