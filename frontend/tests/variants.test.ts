import { describe, expect, it } from "vitest";
import { buildVariants } from "@/features/products/variants";

describe("buildVariants", () => {
  it("combines options, accepting Arabic commas and dropping duplicates", () => {
    expect(buildVariants([{ name: "a", values: "S، M, S" }, { name: "b", values: "red" }])).toEqual([
      "S / red",
      "M / red",
    ]);
  });

  it("ignores empty options", () => {
    expect(buildVariants([{ name: "", values: "" }])).toEqual([]);
  });
});
