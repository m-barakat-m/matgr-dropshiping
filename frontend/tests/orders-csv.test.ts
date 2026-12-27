import { describe, expect, it } from "vitest";
import { ordersCsv } from "@/features/orders/csv";
import type { Order } from "@/features/orders/model";

const order: Order = {
  id: "1", number: 7, status: "pending", isLocked: false, total: "100.00", currency: "EGP",
  createdAt: "2026-12-23T23:30:00Z", customer: { name: '=HYPERLINK("x")', phone: "01000000001" },
};

describe("orders csv", () => {
  it("neutralises formulas, keeps the phone zero and uses the Cairo day", () => {
    const [, row] = ordersCsv([order]).split("\r\n");
    expect(row).toBe('"7","2026-12-24","pending","100.00","EGP","\'=HYPERLINK(""x"")","\t01000000001"');
  });

  it("leaves a locked order without customer data", () => {
    expect(ordersCsv([{ ...order, customer: null }]).endsWith(',"","\t"')).toBe(true);
  });
});
