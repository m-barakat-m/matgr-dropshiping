import { request } from "@/lib/api";
import type { Role } from "./model";

type RoleBody = { name: string; permissions: string[] };

export const listRoles = (storeId: string) => request<Role[]>(`/stores/${storeId}/roles`);
export const createRole = (storeId: string, body: RoleBody) =>
  request<Role>(`/stores/${storeId}/roles`, { method: "POST", body });
export const updateRole = (storeId: string, roleId: string, body: RoleBody) =>
  request<Role>(`/stores/${storeId}/roles/${roleId}`, { method: "PATCH", body });
export const deleteRole = (storeId: string, roleId: string) =>
  request<void>(`/stores/${storeId}/roles/${roleId}`, { method: "DELETE" });
