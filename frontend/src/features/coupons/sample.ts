import type { Coupon } from "./model";

/** بيانات تجريبية إلى أن تتوفر عقود الكوبونات */
export const sampleCoupons: Coupon[] = [
  { code: "WELCOME10", type: "percent", value: 10, minSubtotal: 0, maxUses: null, usedCount: 34, endsAt: null, isActive: true },
  { code: "SHOES50", type: "fixed", value: 50, minSubtotal: 500, maxUses: 100, usedCount: 100, endsAt: null, isActive: true },
  { code: "SUMMER", type: "percent", value: 20, minSubtotal: 300, maxUses: 200, usedCount: 58, endsAt: "2026-09-01", isActive: true },
];
