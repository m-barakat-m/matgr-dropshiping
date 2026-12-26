import { describe, expect, it } from "vitest";
import { couponStatus, emptyDraft, invalidFields } from "@/features/coupons/model";
import { sampleCoupons } from "@/features/coupons/sample";

const today = "2026-12-27";

describe("coupons", () => {
  it("validates a draft", () => {
    expect(invalidFields({ ...emptyDraft, code: "new20", value: "20" }, sampleCoupons, today)).toEqual([]);
    expect(invalidFields({ ...emptyDraft, code: "welcome10", value: "101", maxUses: "0", endsAt: "2026-01-01" }, sampleCoupons, today))
      .toEqual(["code", "value", "maxUses", "endsAt"]);
  });

  it("derives the status", () => {
    expect(sampleCoupons.map((coupon) => couponStatus(coupon, today))).toEqual(["active", "usedUp", "expired"]);
  });
});
