import { describe, expect, it } from "vitest";
import { checkSubdomain } from "@/features/stores/subdomain";

describe("checkSubdomain", () => {
  it("accepts valid names", () => {
    for (const name of ["abc", "nile-shop", "a".repeat(63)]) expect(checkSubdomain(name)).toBeUndefined();
  });

  it("rejects bad format and reserved names", () => {
    for (const name of ["ab", "-abc", "abc-", "Ab1", "a_b", "a".repeat(64)]) expect(checkSubdomain(name)).toBe("format");
    expect(checkSubdomain("admin")).toBe("reserved");
  });
});
