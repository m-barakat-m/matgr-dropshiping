import type { IconName } from "@/widgets/Icon";

export interface AdminNavItem {
  key: string;
  href: string;
  icon: IconName;
  /** يكفي امتلاك إحداها لعرض العنصر، والتحقق الفعلي في الخادم */
  permissions?: string[];
}

export interface AdminNavGroup {
  key: string;
  items: AdminNavItem[];
}

export const adminNavigation: AdminNavGroup[] = [
  {
    key: "main",
    items: [
      { key: "overview", href: "/admin", icon: "home" },
    ],
  },
  {
    key: "network",
    items: [
      { key: "merchants", href: "/admin/merchants", icon: "users", permissions: ["admin:merchants", "admin:merchants:read"] },
      { key: "stores", href: "/admin/stores", icon: "box", permissions: ["admin:stores", "admin:stores:read"] },
    ],
  },
  {
    key: "finance",
    items: [
      { key: "topups", href: "/admin/topups", icon: "wallet", permissions: ["admin:wallet"] },
      { key: "pricing", href: "/admin/pricing", icon: "sliders", permissions: ["admin:pricing"] },
      { key: "creditTiers", href: "/admin/credit-tiers", icon: "grid", permissions: ["admin:pricing", "admin:wallet"] },
      { key: "plans", href: "/admin/plans", icon: "ticket", permissions: ["admin:pricing"] },
      { key: "subscriptions", href: "/admin/subscriptions", icon: "card", permissions: ["admin:wallet", "admin:pricing"] },
    ],
  },
  {
    key: "content",
    items: [
      { key: "themes", href: "/admin/themes", icon: "brush", permissions: ["admin:themes"] },
      { key: "notifications", href: "/admin/notifications", icon: "share", permissions: ["admin:stores", "admin:stores:read", "admin:merchants", "admin:merchants:read", "admin:wallet"] },
    ],
  },
  {
    key: "operations",
    items: [
      { key: "orders", href: "/admin/orders", icon: "bag", permissions: ["admin:orders:read"] },
      { key: "analytics", href: "/admin/analytics", icon: "chart" },
      { key: "audit", href: "/admin/audit", icon: "history", permissions: ["admin:audit"] },
    ],
  },
  {
    key: "system",
    items: [
      { key: "integrations", href: "/admin/integrations", icon: "truck", permissions: ["admin:stores", "admin:stores:read"] },
      { key: "staff", href: "/admin/staff", icon: "shield", permissions: ["admin:merchants"] },
    ],
  },
];

/** صلاحية القراءة يغطيها الدور الكامل، كما في admin-permissions في الخادم */
export function hasAdminPermission(held: readonly string[], required: string): boolean {
  if (held.includes(required)) return true;
  if (required === "admin:merchants:read" && held.includes("admin:merchants")) return true;
  if (required === "admin:stores:read" && held.includes("admin:stores")) return true;
  return false;
}

export function canSeeItem(held: readonly string[], item: AdminNavItem): boolean {
  if (!item.permissions || item.permissions.length === 0) return true;
  return item.permissions.some((permission) => hasAdminPermission(held, permission));
}

export function visibleNavigation(held: readonly string[]): AdminNavGroup[] {
  return adminNavigation
    .map((group) => ({ ...group, items: group.items.filter((item) => canSeeItem(held, item)) }))
    .filter((group) => group.items.length > 0);
}

export const isActivePath = (pathname: string, href: string) =>
  href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
