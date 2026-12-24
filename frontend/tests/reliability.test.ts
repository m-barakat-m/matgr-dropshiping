import { describe, expect, it } from "vitest";
import { reliability } from "@/features/orders/reliability";

const of = (confirmed: number, unconfirmed: number, received: number, refused: number) =>
  reliability({ confirmed, unconfirmed, received, refused });

describe("customer reliability", () => {
  it("treats a customer with no history as new", () => {
    expect(of(0, 0, 0, 0)).toEqual({ level: "new", score: undefined });
  });

  it("follows the weaker of confirmation and receipt", () => {
    expect(of(10, 0, 4, 1)).toEqual({ level: "good", score: 80 });
    expect(of(10, 0, 1, 1)).toEqual({ level: "medium", score: 50 });
    expect(of(1, 3, 5, 0)).toEqual({ level: "risk", score: 25 });
  });

  it("uses the only known rate", () => {
    expect(of(2, 0, 0, 0)).toEqual({ level: "good", score: 100 });
  });
});
