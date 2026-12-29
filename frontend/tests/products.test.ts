import { describe, expect, it } from "vitest";
import { toRow } from "@/features/products/model";

describe("product rows", () => {
  it("picks the locale name and sums variant stock", () => {
    const product = { id: "1", name: { ar: "قميص", en: "Shirt" }, basePrice: "250.00", images: [], variants: [{ stock: 2 }, { stock: 3 }], stock: null };
    expect(toRow(product, "en")).toEqual({ id: "1", name: "Shirt", price: 250, stock: 5 });
  });

  it("leaves stock unknown without variants", () => {
    expect(toRow({ id: "1", name: { ar: "قميص" }, basePrice: "1", images: [], variants: [], stock: null }, "en")).toMatchObject({ name: "قميص", stock: null });
  });
});
