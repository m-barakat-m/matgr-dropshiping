import { API_URL, ApiError, request } from "@/lib/api";
import type { ThemeConfig } from "./model";

/** رد مسارات /stores/:storeId/theme، وتتحقق parseConfig من المحتوى */
export interface ServerTheme {
  draft: unknown;
  published: unknown;
  publishedAt: string | null;
}

const base = (storeId: string) => `/stores/${storeId}/theme`;

export const getTheme = (storeId: string) => request<ServerTheme>(base(storeId));
export const saveDraft = (storeId: string, config: ThemeConfig) =>
  request<ServerTheme>(base(storeId), { method: "PATCH", body: config });
export const publishDraft = (storeId: string) => request<ServerTheme>(`${base(storeId)}/publish`, { method: "POST" });

/** الإعداد العام للمتجر، بلا دخول */
export const getPublicTheme = (subdomain: string) =>
  request<{ name?: string; theme: unknown }>(`/storefront/${encodeURIComponent(subdomain)}`);

interface UploadTicket {
  uploadUrl: string;
  headers: Record<string, string>;
  publicUrl: string;
}

export const uploadsToServer = Boolean(API_URL);

/** يرفع صورة مصغرة (data URL) إلى التخزين ويعيد رابطها العام */
export async function uploadThemeImage(storeId: string, kind: "logo" | "banner", dataUrl: string) {
  const image = await (await fetch(dataUrl)).blob();
  const ticket = await request<UploadTicket>(`${base(storeId)}/media/upload-url`, {
    method: "POST",
    body: { kind, contentType: image.type, size: image.size },
  });
  const uploaded = await fetch(ticket.uploadUrl, { method: "PUT", headers: ticket.headers, body: image });
  if (!uploaded.ok) throw new ApiError("STORAGE_ERROR");
  return ticket.publicUrl;
}
