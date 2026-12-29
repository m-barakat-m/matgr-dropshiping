import { describe, expect, it } from "vitest";
import { draftOf, productChanges, type ProductDetails } from "@/features/products/edit";

const product: ProductDetails = {
  id: "1", name: { ar: "قميص" }, basePrice: "100", stock: null, images: [], categoryIds: ["a", "b"],
  options: [{ name: "المقاس", values: [{ value: "M" }, { value: "XL", price: "120" }] }],
  variants: [{ values: ["M"], stock: 2 }, { values: ["XL"], stock: 3 }],
};

describe("product edit", () => {
  it("sends nothing when nothing changed", () => {
    expect(productChanges(draftOf(product), draftOf(product))).toEqual({});
  });

  it("keeps variants out unless they changed", () => {
    const before = draftOf(product);
    expect(productChanges(before, { ...before, base: "90" })).toEqual({ basePrice: "90" });
    const restocked = productChanges(before, { ...before, stockByVariant: { M: "5", XL: "3" } });
    expect(restocked.variants).toEqual([{ values: ["M"], stock: 5 }, { values: ["XL"], stock: 3 }]);
    expect(restocked.options?.[0]?.values).toEqual([{ value: "M" }, { value: "XL", price: "120" }]);
  });

  it("clears options and category", () => {
    const before = draftOf(product);
    const after = { ...before, categoryId: "", stock: "4", options: [{ name: "", values: "" }] };
    expect(productChanges(before, after)).toEqual({ categoryIds: [], options: [], variants: [], stock: 4 });
  });
});
