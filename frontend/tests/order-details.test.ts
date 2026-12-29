import { describe, expect, it } from "vitest";
import { addressLines, itemName } from "@/features/orders/model";
import { sampleDetails } from "@/features/orders/sample";

describe("order details", () => {
  it("picks the locale name with a fallback", () => {
    expect(itemName({ ar: "قميص", en: "Shirt" }, "en")).toBe("Shirt");
    expect(itemName({ en: "Shirt" }, "ar")).toBe("Shirt");
  });

  it("lists the address parts and skips empty notes", () => {
    expect(addressLines({ country: "مصر", governorate: "دمياط", city: "دمياط", street: "1 شارع", notes: " " }))
      .toEqual(["مصر", "دمياط", "دمياط", "1 شارع"]);
    expect(addressLines(null)).toEqual([]);
  });

  it("hides the address of a locked order and rejects unknown ids", () => {
    expect(sampleDetails("o1065")?.shippingAddress).toBeNull();
    expect(sampleDetails("nope")).toBeUndefined();
  });
});
