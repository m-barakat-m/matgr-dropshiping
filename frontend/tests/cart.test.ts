import { describe, expect, it } from "vitest";
import { cartRows, itemCount, parseCart, setQuantity } from "@/features/storefront/cart";
import { sampleProducts } from "@/features/storefront/sample";

const item = { slug: "cotton-t-shirt", values: ["XL", "Black"] };

describe("cart", () => {
  it("adds, updates and removes a line", () => {
    const one = setQuantity([], item, 1);
    expect(setQuantity(one, item, 3)).toEqual([{ ...item, quantity: 3 }]);
    expect(setQuantity(one, item, 0)).toEqual([]);
  });

  it("prices from the product and never exceeds stock", () => {
    const rows = cartRows([{ ...item, quantity: 9 }, { slug: "gone", values: [], quantity: 1 }], sampleProducts);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ quantity: 3, price: 290, total: 870 });
    expect(itemCount([{ ...item, quantity: 2 }])).toBe(2);
  });

  it("ignores damaged saved data", () => {
    expect(parseCart("{oops")).toEqual([]);
    expect(parseCart(JSON.stringify([{ slug: "a", values: [], quantity: -1 }, { ...item, quantity: 2 }]))).toEqual([{ ...item, quantity: 2 }]);
  });
});
