import { request, requestText } from "@/lib/api";
import type { summarize } from "./model";

export type Summary = ReturnType<typeof summarize>;

const query = (from: string, to: string) => {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return params.size ? `?${params}` : "";
};

/** المفتاح "معرف المتجر|من|إلى" حتى يعاد التحميل عند تغير أي منها */
export function loadSummary(key: string) {
  const [storeId = "", from = "", to = ""] = key.split("|");
  return request<Summary>(`/stores/${storeId}/stats${query(from, to)}`);
}

export const exportOrders = (storeId: string, from: string, to: string) =>
  requestText(`/stores/${storeId}/stats/export${query(from, to)}`);
