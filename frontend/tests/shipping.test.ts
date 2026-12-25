import { describe, expect, it } from "vitest";
import { isPrice, takenGovernorates, validateZone } from "@/features/shipping/model";
import { sampleShipping } from "@/features/shipping/sample";

describe("shipping zones", () => {
  it("accepts zero or more with two decimals at most", () => {
    for (const value of ["0", "55", "12.50"]) expect(isPrice(value), value).toBe(true);
    for (const value of ["", "-1", "1.234", "abc", "1,5"]) expect(isPrice(value), value).toBe(false);
  });

  it("excludes governorates of other zones only", () => {
    const [first, second] = sampleShipping.zones;
    const taken = takenGovernorates(sampleShipping.zones, first!.id);
    expect([...taken]).toEqual(second!.governorateIds);
  });

  it("requires a name, a price and a governorate", () => {
    expect(validateZone({ countryId: "c", name: " ", price: "x", isActive: true, governorateIds: [] })).toEqual({
      name: "required",
      price: "price",
      governorates: "required",
    });
  });
});
