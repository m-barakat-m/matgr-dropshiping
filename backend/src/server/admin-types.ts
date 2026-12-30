import type { IncomingMessage } from 'node:http';
import type { AdminPermission } from '../rbac/admin-permissions.ts';
import type { AdminPrincipal } from './admin-auth.ts';

export type RequireAdminFn = (
  request: IncomingMessage,
  permissions: readonly AdminPermission[],
) => AdminPrincipal;
