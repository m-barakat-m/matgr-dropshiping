import { describe, expect, it } from "vitest";
import { addressLines, itemName } from "@/features/orders/model";
import { sampleDetails } from "@/features/orders/sample";

describe("order details", () => {
  it("shows a plain or localized item name", () => {
    expect(itemName("Shirt", "ar")).toBe("Shirt");
    expect(itemName({ en: "Shirt" }, "ar")).toBe("Shirt");
  });

  it("keeps only text address parts", () => {
    expect(addressLines({ city: "الدقي", id: 3, note: " " })).toEqual(["الدقي"]);
    expect(addressLines(null)).toEqual([]);
  });

  it("hides the address of a locked order and rejects unknown ids", () => {
    expect(sampleDetails("o1065")?.shippingAddress).toBeNull();
    expect(sampleDetails("nope")).toBeUndefined();
  });
});
