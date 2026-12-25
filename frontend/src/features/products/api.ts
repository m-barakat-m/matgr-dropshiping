import { request } from "@/lib/api";
import type { Product } from "./model";

/** أقصى limit في العقود */
export const PAGE_LIMIT = 100;

export const listProducts = (storeId: string) => request<Product[]>(`/stores/${storeId}/products?limit=${PAGE_LIMIT}`);
export const deleteProduct = (storeId: string, productId: string) =>
  request<void>(`/stores/${storeId}/products/${productId}`, { method: "DELETE" });
