import { request } from "@/lib/api";
import type { Product } from "./model";
import type { ProductBody } from "./payload";

/** أقصى limit في العقود */
export const PAGE_LIMIT = 100;

export const listProducts = (storeId: string) => request<Product[]>(`/stores/${storeId}/products?limit=${PAGE_LIMIT}`);
export const createProduct = (storeId: string, body: ProductBody) =>
  request<unknown>(`/stores/${storeId}/products`, { method: "POST", body });
export const deleteProduct = (storeId: string, productId: string) =>
  request<void>(`/stores/${storeId}/products/${productId}`, { method: "DELETE" });
