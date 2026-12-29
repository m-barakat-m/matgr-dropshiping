import { describe, expect, it } from "vitest";
import { reliability } from "@/features/orders/reliability";

const of = (confirmed: number, unconfirmed: number, received: number, refused: number) =>
  reliability({ confirmed, unconfirmed, received, refused });

describe("customer reliability", () => {
  it("treats a customer with no history as new", () => {
    expect(of(0, 0, 0, 0)).toEqual({ level: "new", score: undefined, orders: 0, dots: 0 });
  });

  it("weighs receipt more than confirmation", () => {
    expect(of(10, 0, 4, 1)).toMatchObject({ level: "good", score: 87 });
    expect(of(10, 0, 1, 1)).toMatchObject({ level: "medium", score: 68 });
    expect(of(1, 3, 0, 5)).toMatchObject({ level: "risk", score: 9 });
  });

  it("uses the only known rate", () => {
    expect(of(2, 0, 0, 0)).toMatchObject({ level: "good", score: 100 });
  });

  it("fills one dot per order tier", () => {
    const dots = [1, 5, 6, 10, 11, 20, 21, 50, 51, 300].map((orders) => of(orders, 0, 0, 0).dots);
    expect(dots).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
});
