import { describe, expect, it } from "vitest";
import ar from "../../locales/ar/translation.json";
import { permissions } from "@/features/roles/catalog";
import { canGrant, groupPermissions, roles } from "@/features/roles/model";

describe("roles and permissions", () => {
  it("translates every permission and group", () => {
    const labels = ar.permissions as Record<string, string>;
    const groups = ar.permissionGroups as Record<string, string>;
    for (const permission of permissions) expect(labels[permission.replace(":", "_")], permission).toBeTruthy();
    for (const [group] of groupPermissions()) expect(groups[group], group).toBeTruthy();
  });

  it("keeps owner-only permissions out of every other role", () => {
    for (const role of roles.filter((r) => r.key !== "owner")) expect(role.permissions).not.toContain("store:delete");
  });

  it("never grants what the member does not hold", () => {
    expect(canGrant(["orders:read"], "orders:read")).toBe(true);
    expect(canGrant(["orders:read"], "wallet:read")).toBe(false);
    expect(canGrant(undefined, "store:delete")).toBe(false);
  });
});
