import { describe, expect, it, vi } from "vitest";
import { listCustomers, PAGE_LIMIT } from "@/features/customers/api";
import { customers } from "@/features/customers/sample";
import { reliability } from "@/features/orders/reliability";
import { request } from "@/lib/api";

vi.mock("@/lib/api", () => ({ request: vi.fn() }));

describe("store customers", () => {
  it("keeps sample aggregates consistent with the reliability indicator", () => {
    for (const customer of customers) {
      expect(customer.ordersCount).toBe(reliability(customer.history).orders);
      expect(customer.totalSpent).toMatch(/^\d+\.\d{2}$/);
    }
    expect(new Set(customers.map((customer) => customer.phone)).size).toBe(customers.length);
    const dates = customers.map((customer) => customer.lastOrderAt);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("requests the first page sorted by last order", async () => {
    vi.mocked(request).mockResolvedValue([]);
    await listCustomers("s1");
    expect(request).toHaveBeenCalledWith(`/stores/s1/customers?limit=${PAGE_LIMIT}&sort=-lastOrderAt`);
  });
});
