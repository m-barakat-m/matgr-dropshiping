import { describe, expect, it } from "vitest";
import { draftError, toProductBody, type ProductDraft } from "@/features/products/payload";

const draft: ProductDraft = {
  names: { ar: " قميص ", en: "" },
  base: "250",
  stock: "",
  options: [{ name: "المقاس", values: "S, XL" }, { name: "", values: "" }],
  byValue: { "0:XL": "300" },
  byVariant: {},
  stockByVariant: { XL: "4" },
};

describe("product body", () => {
  it("sends values with optional prices and one variant per combination", () => {
    expect(toProductBody(draft)).toEqual({
      name: { ar: "قميص" },
      basePrice: "250",
      options: [{ name: "المقاس", values: [{ value: "S" }, { value: "XL", price: "300" }] }],
      variants: [{ values: ["S"], stock: 0 }, { values: ["XL"], stock: 4 }],
    });
  });

  it("sends product stock when there are no options", () => {
    expect(toProductBody({ ...draft, options: [], stock: "7" })).toEqual({ name: { ar: "قميص" }, basePrice: "250", stock: 7 });
  });

  it("rejects unnamed options, zero prices and fractional stock", () => {
    expect(draftError(draft)).toBeUndefined();
    expect(draftError({ ...draft, options: [{ name: " ", values: "S" }] })).toBe("optionName");
    expect(draftError({ ...draft, byValue: { "0:XL": "0" } })).toBe("price");
    expect(draftError({ ...draft, stockByVariant: { S: "1.5" } })).toBe("stock");
  });
});
