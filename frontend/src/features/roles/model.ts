import { ownerOnly, permissions, systemRoles } from "./catalog";

export interface Role {
  id: string;
  key: string;
  /** اسم الدور المخصص. أدوار النظام تُترجم من roles.<key> */
  name?: string;
  isSystem: boolean;
  permissions: readonly string[];
}

export const roles: Role[] = [
  ...Object.entries(systemRoles).map(([key, list]) => ({ id: key, key, isSystem: true, permissions: list })),
  { id: "custom_1", key: "custom_1", name: "Customer care", isSystem: false, permissions: ["orders:read", "customers:read", "orders:update"] },
];

/** صلاحيات مجمعة حسب القسم (ما قبل ":") بترتيب القائمة */
export function groupPermissions(list: readonly string[] = permissions) {
  const groups = new Map<string, string[]>();
  for (const permission of list) {
    const [group = ""] = permission.split(":");
    groups.set(group, [...(groups.get(group) ?? []), permission]);
  }
  return [...groups];
}

/** ":" فاصل namespace في i18next فيُستبدل */
export const permissionKey = (permission: string) => `permissions.${permission.replace(":", "_")}`;

/** لا يمنح أحد صلاحية لا يملكها (docs/04). undefined: وضع المعاينة */
export const canGrant = (own: readonly string[] | undefined, permission: string) =>
  !(ownerOnly as readonly string[]).includes(permission) && (own === undefined || own.includes(permission));
