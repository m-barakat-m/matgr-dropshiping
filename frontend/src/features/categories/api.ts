import { request } from "@/lib/api";
import type { Category, CategoryBody } from "./model";

const base = (storeId: string) => `/stores/${storeId}/categories`;

export const listCategories = (storeId: string) => request<Category[]>(base(storeId));
export const createCategory = (storeId: string, body: CategoryBody) =>
  request<Category>(base(storeId), { method: "POST", body });
export const updateCategory = (storeId: string, id: string, body: CategoryBody) =>
  request<Category>(`${base(storeId)}/${id}`, { method: "PATCH", body });
export const removeCategory = (storeId: string, id: string) =>
  request<void>(`${base(storeId)}/${id}`, { method: "DELETE" });
