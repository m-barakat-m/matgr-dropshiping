import { request, type User } from "@/lib/api";

export interface StoreInfo {
  name: string;
  subdomain: string;
  defaultLocale: string;
  currency: string;
}

export type StoreChanges = Pick<StoreInfo, "name" | "defaultLocale" | "currency">;

export const getStore = async (storeId: string) =>
  (await request<{ store: StoreInfo }>(`/stores/${storeId}`)).store;
export const updateStore = (storeId: string, changes: StoreChanges) =>
  request<unknown>(`/stores/${storeId}`, { method: "PATCH", body: changes });

export const getAccountUser = async () => (await request<{ user: User }>("/auth/me")).user;
export const updateAccount = (changes: Pick<User, "name" | "locale">) =>
  request<unknown>("/auth/me", { method: "PATCH", body: changes });
export const changePassword = (currentPassword: string, newPassword: string) =>
  request<void>("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
