import { request } from "@/lib/api";

/** لا يعيد الخادم المفاتيح أبداً */
export interface Gateway {
  id: string;
  provider: string;
  isActive: boolean;
}

const base = (storeId: string) => `/stores/${storeId}/payment-gateways`;

export const listGateways = (storeId: string) => request<Gateway[]>(base(storeId));
export const connectGateway = (storeId: string, body: { provider: string; apiKey: string; apiSecret: string }) =>
  request<Gateway>(base(storeId), { method: "POST", body });
export const setGatewayActive = (storeId: string, id: string, isActive: boolean) =>
  request<Gateway>(`${base(storeId)}/${id}`, { method: "PATCH", body: { isActive } });
export const removeGateway = (storeId: string, id: string) => request<void>(`${base(storeId)}/${id}`, { method: "DELETE" });
