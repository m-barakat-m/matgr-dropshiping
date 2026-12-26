import { describe, expect, it } from "vitest";
import { emptyAddress, invalidFields } from "@/features/storefront/checkout";

describe("checkout address", () => {
  it("lists missing and invalid fields", () => {
    expect(invalidFields(emptyAddress)).toHaveLength(6);
    const full = { name: "Sara", phone: "01000000001", countryId: "c", governorateId: "g", city: "x", street: "y" };
    expect(invalidFields(full)).toEqual([]);
    expect(invalidFields({ ...full, phone: "123", street: "  " })).toEqual(["phone", "street"]);
  });
});
