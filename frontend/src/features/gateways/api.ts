import { request } from "@/lib/api";

export interface ProviderField {
  key: string;
  secret: boolean;
  required: boolean;
}

export interface Provider {
  id: string;
  countries: string[];
  fields: ProviderField[];
}

export type GatewayMode = "test" | "live";

/** لا يعيد الخادم المفاتيح السرية أبداً */
export interface Gateway {
  id: string;
  provider: string;
  mode: GatewayMode;
  isActive: boolean;
  verifiedAt: string | null;
  /** رابط استقبال مدفوعات هذا المزود، يعيده الخادم مع كل عرض */
  webhookUrl: string;
}

const base = (storeId: string) => `/stores/${storeId}/payment-gateways`;

export const listProviders = () => request<Provider[]>("/payment-providers");
export const listGateways = (storeId: string) => request<Gateway[]>(base(storeId));
export const connectGateway = (
  storeId: string,
  body: { provider: string; mode: GatewayMode; credentials: Record<string, string> },
) => request<Gateway>(base(storeId), { method: "POST", body });
export const verifyGateway = (storeId: string, id: string) => request<void>(`${base(storeId)}/${id}/verify`, { method: "POST" });
export const setGatewayActive = (storeId: string, id: string, isActive: boolean) =>
  request<Gateway>(`${base(storeId)}/${id}`, { method: "PATCH", body: { isActive } });
export const removeGateway = (storeId: string, id: string) => request<void>(`${base(storeId)}/${id}`, { method: "DELETE" });
