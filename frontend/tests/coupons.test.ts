import { describe, expect, it } from "vitest";
import { couponStatus, emptyDraft, invalidFields, toBody } from "@/features/coupons/model";
import { sampleCoupons } from "@/features/coupons/sample";

const today = "2026-12-27";

describe("coupons", () => {
  it("validates a draft", () => {
    expect(invalidFields({ ...emptyDraft, code: "new20", value: "20" }, sampleCoupons, today)).toEqual([]);
    expect(invalidFields({ ...emptyDraft, code: "welcome10", value: "101", maxUses: "0", endsAt: "2026-01-01" }, sampleCoupons, today))
      .toEqual(["code", "value", "maxUses", "endsAt"]);
    expect(invalidFields({ ...emptyDraft, code: "later", value: "5", startsAt: "2027-02-01", endsAt: "2027-01-01" }, sampleCoupons, today))
      .toEqual(["endsAt"]);
  });

  it("builds the server body", () => {
    expect(toBody({ ...emptyDraft, code: " new20 ", value: "20" }))
      .toMatchObject({ code: "NEW20", value: 20, minSubtotal: 0, maxUses: null, startsAt: null, isActive: true });
  });

  it("derives the status", () => {
    expect(sampleCoupons.map((coupon) => couponStatus(coupon, today))).toEqual(["active", "usedUp", "expired"]);
  });
});
