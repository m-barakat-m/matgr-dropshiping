import { describe, expect, it } from "vitest";
import { isCreditLimit } from "@/features/admin/model";

describe("credit limit", () => {
  it("accepts only non-negative amounts with up to two decimals", () => {
    expect(["0", "100", " 12.50 "].every(isCreditLimit)).toBe(true);
    expect(["", "-1", "1.234", "1e3", "abc", "Infinity"].some(isCreditLimit)).toBe(false);
  });
});
