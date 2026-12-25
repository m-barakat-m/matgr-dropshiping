import { describe, expect, it } from "vitest";
import { filterOrders } from "@/features/orders/filter";
import { nextStatuses } from "@/features/orders/model";
import { orders } from "@/features/orders/sample";
import { validateInvite } from "@/features/team/invite";

describe("invite validation", () => {
  it("allows a link invite without email but needs a role", () => {
    expect(validateInvite("", ["viewer"])).toEqual({ email: false, roles: false });
    expect(validateInvite("abc", [])).toEqual({ email: true, roles: true });
  });
});

describe("order filters", () => {
  it("combines status with an inclusive date range", () => {
    const ids = filterOrders(orders, { status: "delivered", from: "2026-12-20", to: "2026-12-20" }).map((o) => o.number);
    expect(ids).toEqual([1062]);
  });

  it("keeps everything when no filter is set", () => {
    expect(filterOrders(orders, { status: "", from: "", to: "" })).toHaveLength(orders.length);
  });
});

describe("status options", () => {
  it("follows the server transitions, hiding cancel without its permission", () => {
    expect(nextStatuses("pending", false)).toEqual(["confirmed"]);
    expect(nextStatuses("pending", true)).toEqual(["confirmed", "cancelled"]);
    expect(nextStatuses("cancelled", true)).toEqual([]);
  });
});
