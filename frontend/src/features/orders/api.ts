import { request } from "@/lib/api";
import type { Order, OrderDetails, OrderFilter, StatusChange } from "./model";

/** أقصى limit في العقود */
export const PAGE_LIMIT = 100;

export function listOrders(storeId: string, filter: OrderFilter) {
  const query = new URLSearchParams({ limit: String(PAGE_LIMIT), sort: "-createdAt" });
  for (const [key, value] of Object.entries(filter)) if (value) query.set(key, value);
  return request<Order[]>(`/stores/${storeId}/orders?${query}`);
}

export const updateOrderStatus = (storeId: string, orderId: string, change: StatusChange) =>
  request<unknown>(`/stores/${storeId}/orders/${orderId}/status`, { method: "PATCH", body: change });

export const getOrder = (storeId: string, orderId: string) =>
  request<OrderDetails>(`/stores/${storeId}/orders/${encodeURIComponent(orderId)}`);
