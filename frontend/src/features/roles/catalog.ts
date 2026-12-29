/**
 * نسخة للعرض من backend/src/rbac/permissions.ts (Mohamed).
 * تُستبدل بـ GET /permissions و GET /stores/:storeId/roles عند عمل الخادم.
 */
export const permissions = [
  "settings:read", "settings:update", "store:delete",
  "staff:read", "staff:invite", "staff:update", "staff:remove", "roles:manage", "audit:read",
  "products:read", "products:create", "products:update", "products:delete",
  "categories:read", "categories:create", "categories:update", "categories:delete",
  "inventory:read", "inventory:adjust",
  "orders:read", "orders:create", "orders:update", "orders:update_status", "orders:cancel", "orders:refund",
  "customers:read", "customers:export", "invoices:print",
  "wallet:read", "wallet:topup_request", "gateways:read", "gateways:manage",
  "stats:read", "stats:export", "marketing:manage", "themes:read", "themes:customize", "shipping:manage", "coupons:manage",
] as const;

export type Permission = (typeof permissions)[number];

/** صلاحيات لا تُمنح لأي دور غير المالك */
export const ownerOnly: readonly Permission[] = ["store:delete"];

const base: Permission[] = ["settings:read"];
const view: Permission[] = ["products:read", "categories:read"];
const catalog: Permission[] = [...view, "products:create", "products:update", "categories:create", "categories:update"];
const orderDesk: Permission[] = ["orders:read", "orders:update", "orders:update_status", "customers:read", "invoices:print"];
const stock: Permission[] = [...view, "inventory:read", "inventory:adjust", "orders:read", "invoices:print"];
const finance: Permission[] = ["orders:read", "wallet:read", "stats:read", "invoices:print"];
const team: Permission[] = ["staff:read", "staff:invite", "staff:update", "staff:remove"];

const role = (...groups: Permission[][]): readonly Permission[] => [...new Set([...base, ...groups.flat()])];

export const systemRoles = {
  owner: permissions,
  general_manager: permissions.filter((p) => !ownerOnly.includes(p)),
  general_supervisor: role(catalog, orderDesk, stock, ["orders:create", "orders:cancel", "staff:read", "stats:read"]),
  supervision_manager: role(orderDesk, team, ["orders:cancel", "stats:read"]),
  supervisor: role(orderDesk, ["orders:cancel", "staff:read"]),
  accounts_manager: role(finance, ["orders:refund", "wallet:topup_request", "gateways:read", "gateways:manage", "stats:export"]),
  accountant: role(finance),
  warehouse_manager: role(stock, ["orders:update_status", "stats:read"]),
  warehouse_staff: role(stock),
  products_manager: role(catalog, ["products:delete", "categories:delete", "inventory:read", "stats:read"]),
  products_officer: role(catalog),
  data_analyst: role(view, ["orders:read", "inventory:read", "stats:read", "stats:export"]),
  moderator: role(view, ["orders:read", "orders:create", "orders:update", "orders:update_status", "customers:read"]),
  media_buyer: role(view, ["stats:read", "marketing:manage"]),
  viewer: role(view, ["orders:read", "stats:read"]),
} satisfies Record<string, readonly Permission[]>;
