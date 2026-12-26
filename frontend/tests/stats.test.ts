import { describe, expect, it } from "vitest";
import { orders } from "@/features/orders/sample";
import { inRange, summarize, toCsv } from "@/features/stats/model";

describe("statistics", () => {
  it("filters by day and excludes lost orders from sales", () => {
    const selected = inRange(orders, "2026-12-15", "2026-12-20");
    expect(selected.map((order) => order.number)).toEqual([1062, 1061, 1060]);
    expect(summarize(selected)).toMatchObject({ orders: 3, sales: 430, average: 430, deliveryRate: 0.5 });
    expect(summarize([])).toMatchObject({ sales: 0, average: 0, deliveryRate: null });
  });

  it("exports no customer data", () => {
    const csv = toCsv(orders);
    expect(csv.split("\r\n")).toHaveLength(orders.length + 1);
    expect(csv).not.toContain("Ahmed");
    expect(csv).not.toContain("0100");
  });
});
