import { describe, expect, it } from "vitest";
import { findVariant, initialSelection, priceSummary, totalStock } from "@/features/storefront/model";
import { sampleProducts } from "@/features/storefront/sample";

const [shirt, wallet] = sampleProducts;

describe("storefront product", () => {
  it("finds the chosen combination and starts on an available one", () => {
    expect(findVariant(shirt!, ["XL", "Black"])?.finalPrice).toBe("290.00");
    expect(initialSelection(shirt!)).toEqual(["M", "Black"]);
    expect(initialSelection(wallet!)).toEqual([]);
  });

  it("summarizes price and stock", () => {
    expect(priceSummary(shirt!)).toEqual({ min: 250, varies: true });
    expect(priceSummary(wallet!)).toEqual({ min: 320, varies: false });
    expect(totalStock(shirt!)).toBe(26);
    expect(totalStock(wallet!)).toBe(3);
  });
});
