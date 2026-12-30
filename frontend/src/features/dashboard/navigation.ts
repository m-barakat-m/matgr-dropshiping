import type { IconName } from "@/widgets/Icon";

export interface NavItem {
  /** مفتاح الترجمة تحت nav */
  key: string;
  href: string;
  icon: IconName;
  permission?: string;
  ownerOnly?: boolean;
}

/** عناصر المتجر وحده، في الشريط الجانبي */
export const storeGroups: { key: string; items: NavItem[] }[] = [
  {
    key: "home",
    items: [
      { key: "overview", href: "/dashboard", icon: "home" },
      { key: "stats", href: "/dashboard/stats", icon: "chart", permission: "stats:read" },
    ],
  },
  {
    key: "catalog",
    items: [
      { key: "products", href: "/dashboard/products", icon: "box", permission: "products:read" },
      { key: "categories", href: "/dashboard/categories", icon: "grid", permission: "categories:read" },
    ],
  },
  {
    key: "sales",
    items: [
      { key: "orders", href: "/dashboard/orders", icon: "bag", permission: "orders:read" },
      { key: "customers", href: "/dashboard/customers", icon: "user", permission: "customers:read" },
      { key: "coupons", href: "/dashboard/coupons", icon: "ticket", permission: "coupons:manage" },
    ],
  },
  {
    key: "store",
    items: [
      { key: "themes", href: "/dashboard/themes", icon: "brush", permission: "themes:read" },
      { key: "shipping", href: "/dashboard/shipping", icon: "truck", permission: "shipping:manage" },
      { key: "gateways", href: "/dashboard/gateways", icon: "card", permission: "gateways:read" },
      { key: "team", href: "/dashboard/team", icon: "users", permission: "staff:read" },
      { key: "roles", href: "/dashboard/roles", icon: "shield", permission: "staff:read" },
      { key: "audit", href: "/dashboard/audit", icon: "history", permission: "audit:read" },
      { key: "storeSettings", href: "/dashboard/settings", icon: "sliders", permission: "settings:read" },
    ],
  },
];

/** ما يخص الحساب، في الشريط العلوي */
export const accountItems: NavItem[] = [
  { key: "wallet", href: "/dashboard/wallet", icon: "wallet", permission: "wallet:read" },
  { key: "plans", href: "/dashboard/plans", icon: "star", permission: "wallet:read" },
  { key: "referral", href: "/dashboard/referral", icon: "share", ownerOnly: true },
];
