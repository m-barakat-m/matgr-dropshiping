import { afterEach, describe, expect, it, vi } from "vitest";
import { adminApi, withQuery } from "@/features/admin/api";
import { invalidPricing, isMoney, isPositiveMoney, safeReceipt, textWithin } from "@/features/admin/model";
import { canSeeItem, hasAdminPermission, visibleNavigation } from "@/features/admin/navigation";
import { bucketLabel, changeOf, growth, sum } from "@/features/admin/model";
import { adminClient } from "@/lib/api";

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

afterEach(() => {
  adminClient.setSession(null);
  vi.unstubAllGlobals();
});

describe("credit limit", () => {
  it("accepts only non-negative amounts with up to two decimals", () => {
    expect(["0", "100", " 12.50 "].every(isMoney)).toBe(true);
    expect(["", "-1", "1.234", "1e3", "abc", "Infinity"].some(isMoney)).toBe(false);
  });

  it("distinguishes positive money from zero money", () => {
    expect(isPositiveMoney("0.01")).toBe(true);
    expect(isPositiveMoney("0")).toBe(false);
    expect(isMoney("0")).toBe(true);
  });

  it("checks text length after trimming", () => {
    expect(textWithin("  ok  ", 2, 500)).toBe(true);
    expect(textWithin(" x ", 2, 500)).toBe(false);
  });
});

describe("admin pricing", () => {
  const draft = { freeOrdersPerMonth: "100", extraOrderPrice: "1", defaultCreditLimit: "100", unlimitedPriceUsd: "40", usdEgpRate: "50.25", referralPercent: "20", themeAuthorPercent: "50" };

  it("reports the invalid fields only", () => {
    expect(invalidPricing(draft)).toEqual([]);
    expect(invalidPricing({ ...draft, freeOrdersPerMonth: "1.5", usdEgpRate: "0", referralPercent: "101", themeAuthorPercent: "-1" }))
      .toEqual(["freeOrdersPerMonth", "usdEgpRate", "referralPercent", "themeAuthorPercent"]);
  });

  it("opens https receipts only", () => {
    expect([safeReceipt("https://a.test/r.png"), safeReceipt("javascript:alert(1)")]).toEqual(["https://a.test/r.png", undefined]);
  });
});

describe("admin navigation", () => {
  const item = { key: "merchants", href: "/admin/merchants", icon: "users" as const, permissions: ["admin:merchants", "admin:merchants:read"] };

  it("lets a full permission cover its read permission", () => {
    expect(hasAdminPermission(["admin:merchants"], "admin:merchants:read")).toBe(true);
    expect(hasAdminPermission(["admin:merchants:read"], "admin:merchants")).toBe(false);
  });

  it("hides sections a role cannot read", () => {
    expect(canSeeItem(["admin:orders:read"], item)).toBe(false);
    expect(canSeeItem(["admin:merchants:read"], item)).toBe(true);
    const keys = visibleNavigation(["admin:stores:read"]).flatMap((group) => group.items.map((entry) => entry.key));
    expect(keys).toEqual(["overview", "stores", "notifications", "analytics", "integrations"]);
  });
});

describe("admin helpers", () => {
  it("builds query strings without empty values", () => {
    expect(withQuery("/admin/stores", { page: 2, status: "", search: undefined, isActive: true }))
      .toBe("/admin/stores?page=2&isActive=true");
  });

  it("computes growth and bucket labels", () => {
    expect(growth(150, 100)).toBe(50);
    expect(growth(50, 0)).toBeNull();
    expect(bucketLabel("2026-12-29 09", "today")).toBe("09:00");
    expect(bucketLabel("2026-12-29", "week")).toBe("12-29");
    expect(bucketLabel("2026-12", "year")).toBe("2026-12");
  });

  it("sums stat buckets and formats growth badges", () => {
    const buckets = [
      { start: "2026-12-01", orders: 2, sales: 10, delivered: 1, returned: 0 },
      { start: "2026-12-02", orders: 3, sales: 5, delivered: 2, returned: 1 },
    ];
    expect(sum(buckets, "orders")).toBe(5);
    expect(sum(buckets, "sales")).toBe(15);
    expect(sum([], "returned")).toBe(0);
    expect(changeOf(50)).toEqual({ text: "+50.0%", good: true });
    expect(changeOf(-12.5)).toEqual({ text: "-12.5%", good: false });
    expect(changeOf(null)).toBeUndefined();
  });
});

describe("admin api client", () => {
  it("signs in, uses its own bearer token and reads page meta", async () => {
    let merchantPageInit: RequestInit | undefined;
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/admin/auth/login")) {
        return reply(200, {
          success: true,
          data: {
            accessToken: "admin-token",
            expiresIn: 900,
            role: "super_admin",
            permissions: ["admin:merchants"],
            user: { id: "a1", name: "Admin", email: "a@x.co", locale: "ar", role: "super_admin", kind: "admin" },
          },
        });
      }
      if (url.endsWith("/admin/merchants?page=2&limit=20")) {
        merchantPageInit = init;
        return reply(200, { success: true, data: [{ id: "m1" }], meta: { page: 2, limit: 20, total: 21, totalPages: 2 } });
      }
      return reply(404, { success: false, error: { code: "NOT_FOUND" } });
    });
    vi.stubGlobal("fetch", fetchMock);

    await adminApi.login("a@x.co", "admin-password");
    expect(adminClient.hasAccessToken()).toBe(true);
    const page = await adminApi.page<{ id: string }[]>("/admin/merchants", { page: 2, limit: 20 });
    expect(page.meta).toEqual({ page: 2, limit: 20, total: 21, totalPages: 2 });
    expect(page.data).toEqual([{ id: "m1" }]);
    expect(merchantPageInit?.headers).toMatchObject({ Authorization: "Bearer admin-token" });
  });
});
