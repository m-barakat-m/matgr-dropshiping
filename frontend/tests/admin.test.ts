import { describe, expect, it } from "vitest";
import { invalidPricing, isCreditLimit, safeReceipt } from "@/features/admin/model";

describe("credit limit", () => {
  it("accepts only non-negative amounts with up to two decimals", () => {
    expect(["0", "100", " 12.50 "].every(isCreditLimit)).toBe(true);
    expect(["", "-1", "1.234", "1e3", "abc", "Infinity"].some(isCreditLimit)).toBe(false);
  });
});

describe("admin pricing", () => {
  const draft = { freeOrdersPerMonth: "100", extraOrderPrice: "1", defaultCreditLimit: "100", unlimitedPriceUsd: "40", usdEgpRate: "50.25", referralPercent: "20" };

  it("reports the invalid fields only", () => {
    expect(invalidPricing(draft)).toEqual([]);
    expect(invalidPricing({ ...draft, freeOrdersPerMonth: "1.5", usdEgpRate: "0", referralPercent: "101" }))
      .toEqual(["freeOrdersPerMonth", "usdEgpRate", "referralPercent"]);
  });

  it("opens https receipts only", () => {
    expect([safeReceipt("https://a.test/r.png"), safeReceipt("javascript:alert(1)")]).toEqual(["https://a.test/r.png", undefined]);
  });
});
