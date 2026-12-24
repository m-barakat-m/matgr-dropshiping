import { describe, expect, it } from "vitest";
import { buildVariants, resolvePrice, valueKey } from "@/features/products/variants";

describe("buildVariants", () => {
  it("combines options, accepting Arabic commas and dropping duplicates", () => {
    const variants = buildVariants([{ name: "a", values: "S، M, S" }, { name: "b", values: "red" }]);
    expect(variants.map((variant) => variant.label)).toEqual(["S / red", "M / red"]);
  });

  it("ignores empty options", () => {
    expect(buildVariants([{ name: "", values: "" }])).toEqual([]);
  });
});

describe("resolvePrice", () => {
  const variant = { label: "XL / red", keys: [valueKey(0, "XL"), valueKey(1, "red")] };
  const rules = { base: "100", byValue: {}, byVariant: {} };

  it("falls back to the product price", () => {
    expect(resolvePrice(variant, rules)).toBe(100);
  });

  it("takes the highest special value price", () => {
    const byValue = { [valueKey(0, "XL")]: "130", [valueKey(1, "red")]: "120" };
    expect(resolvePrice(variant, { ...rules, byValue })).toBe(130);
  });

  it("lets a specific combination win, including a lower price", () => {
    const byValue = { [valueKey(0, "XL")]: "130" };
    expect(resolvePrice(variant, { ...rules, byValue, byVariant: { "XL / red": "90" } })).toBe(90);
  });
});
