export const ADMIN_PERMISSIONS = [
  'admin:merchants',
  'admin:merchants:read',
  'admin:stores',
  'admin:stores:read',
  'admin:orders:read',
  'admin:wallet',
  'admin:themes',
  'admin:pricing',
  'admin:audit',
  'admin:staff',
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];
export type PlatformRole = 'super_admin' | 'admin' | 'support' | 'billing_admin' | 'board';

export const PLATFORM_ROLES: Record<PlatformRole, readonly AdminPermission[]> = {
  super_admin: ADMIN_PERMISSIONS,
  admin: ['admin:merchants', 'admin:stores', 'admin:wallet', 'admin:themes', 'admin:pricing', 'admin:audit'],
  support: ['admin:merchants:read', 'admin:stores:read', 'admin:orders:read'],
  billing_admin: ['admin:wallet', 'admin:pricing', 'admin:audit'],
  board: ['admin:pricing', 'admin:wallet', 'admin:audit'],
};

export const isPlatformRole = (value: unknown): value is PlatformRole =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(PLATFORM_ROLES, value);

/** يوسع صلاحيات دور الأدمن دائماً دون علامة النجمة */
export function expandAdminPermissions(role: PlatformRole): AdminPermission[] {
  return [...PLATFORM_ROLES[role]];
}

export function hasAdminPermission(held: readonly AdminPermission[], required: AdminPermission): boolean {
  if (held.includes(required)) return true;
  if (required === 'admin:merchants:read' && held.includes('admin:merchants')) return true;
  if (required === 'admin:stores:read' && held.includes('admin:stores')) return true;
  return false;
}

export function hasAnyAdminPermission(held: readonly AdminPermission[], required: readonly AdminPermission[]): boolean {
  return required.some((permission) => hasAdminPermission(held, permission));
}
