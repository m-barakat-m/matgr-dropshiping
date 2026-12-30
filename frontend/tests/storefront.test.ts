import { describe, expect, it } from "vitest";
import { cartRows, orderItems } from "@/features/storefront/cart";
import { findVariant, fromServer, initialSelection, priceSummary, totalStock } from "@/features/storefront/model";
import { sampleProducts } from "@/features/storefront/sample";

const [shirt, wallet] = sampleProducts;

describe("server product and order items", () => {
  it("maps server options to the storefront shape", () => {
    const product = fromServer({ ...shirt!, options: [{ name: "المقاس", values: [{ value: "M" }] }] });
    expect(product.options).toEqual([{ name: { ar: "المقاس" }, values: ["M"] }]);
  });

  it("sends server ids and drops sold out lines", () => {
    const lines = [
      { slug: shirt!.slug, values: ["M", "Black"], quantity: 2 },
      { slug: shirt!.slug, values: ["M", "White"], quantity: 1 },
    ];
    expect(orderItems(cartRows(lines, sampleProducts))).toEqual([{ productId: "p1", variantId: "v1", quantity: 2 }]);
  });
});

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
