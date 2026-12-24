import { OWNER_ONLY, type Permission } from './permissions.ts';

/** صلاحيات العضو هي اتحاد صلاحيات أدواره */
export const resolvePermissions = (roles: readonly (readonly Permission[])[]): ReadonlySet<Permission> =>
  new Set(roles.flat());

/** لا يمنح أحد صلاحية لا يملكها */
export const canGrant = (actor: ReadonlySet<Permission>, requested: readonly Permission[]): boolean =>
  requested.every((p) => actor.has(p));

export const isValidCustomRole = (permissions: readonly Permission[]): boolean =>
  permissions.every((p) => !OWNER_ONLY.includes(p));
