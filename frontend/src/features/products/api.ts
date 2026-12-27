import { ApiError, request } from "@/lib/api";
import type { ProductDetails } from "./edit";
import type { Product } from "./model";
import type { ProductBody } from "./payload";

/** أقصى limit في العقود */
export const PAGE_LIMIT = 100;

export const listProducts = (storeId: string) => request<Product[]>(`/stores/${storeId}/products?limit=${PAGE_LIMIT}`);
export const createProduct = (storeId: string, body: ProductBody) =>
  request<Product>(`/stores/${storeId}/products`, { method: "POST", body });
export const deleteProduct = (storeId: string, productId: string) =>
  request<void>(`/stores/${storeId}/products/${productId}`, { method: "DELETE" });

interface UploadTicket {
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
}

/** ثلاث خطوات: رابط موقع، ثم رفع مباشر إلى التخزين دون رمز الجلسة، ثم ربط المفتاح بالمنتج */
export async function uploadImage(storeId: string, productId: string, file: File) {
  const base = `/stores/${storeId}/products/${productId}/images`;
  const ticket = await request<UploadTicket>(`${base}/upload-url`, { method: "POST", body: { contentType: file.type, size: file.size } });
  const uploaded = await fetch(ticket.uploadUrl, { method: "PUT", headers: ticket.headers, body: file });
  if (!uploaded.ok) throw new ApiError("STORAGE_ERROR");
  await request(base, { method: "POST", body: { key: ticket.key } });
}

export const getProduct = (storeId: string, productId: string) =>
  request<ProductDetails>(`/stores/${storeId}/products/${productId}`);
export const updateProduct = (storeId: string, productId: string, body: Partial<ProductBody>) =>
  request<Product>(`/stores/${storeId}/products/${productId}`, { method: "PATCH", body });
export const removeImage = (storeId: string, productId: string, url: string) =>
  request<{ images: string[] }>(`/stores/${storeId}/products/${productId}/images`, { method: "DELETE", body: { url } });
