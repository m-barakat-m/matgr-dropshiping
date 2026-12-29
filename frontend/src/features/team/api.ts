import { listRoles } from "@/features/roles/api";
import type { Role } from "@/features/roles/model";
import { request } from "@/lib/api";

export interface Member {
  userId: string;
  name: string;
  email: string;
  /** مفاتيح الأدوار كما في /auth/me */
  roles: string[];
}

export interface Invitation {
  id: string;
  email: string | null;
  roles: string[];
  expiresAt: string;
}

export interface TeamData {
  members: Member[];
  invitations: Invitation[];
  roles: Role[];
}

const base = (storeId: string) => `/stores/${storeId}`;

export async function getTeam(storeId: string): Promise<TeamData> {
  const [members, invitations, roles] = await Promise.all([
    request<Member[]>(`${base(storeId)}/staff`),
    request<Invitation[]>(`${base(storeId)}/invitations`),
    listRoles(storeId),
  ]);
  return { members, invitations, roles };
}

export const inviteMember = (storeId: string, roleIds: string[], email?: string) =>
  request<{ inviteUrl: string }>(`${base(storeId)}/staff/invite`, { method: "POST", body: { roleIds, email } });
export const revokeInvitation = (storeId: string, invitationId: string) =>
  request<void>(`${base(storeId)}/invitations/${invitationId}`, { method: "DELETE" });
export const setMemberRoles = (storeId: string, userId: string, roleIds: string[]) =>
  request<void>(`${base(storeId)}/staff/${userId}`, { method: "PATCH", body: { roleIds } });
export const removeMember = (storeId: string, userId: string) =>
  request<void>(`${base(storeId)}/staff/${userId}`, { method: "DELETE" });
export const acceptInvitation = (token: string) =>
  request<{ storeId: string }>("/invitations/accept", { method: "POST", body: { token } });
