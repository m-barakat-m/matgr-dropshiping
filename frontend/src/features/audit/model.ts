import { request } from "@/lib/api";

/** شكل مقترح لسطر سجل التدقيق إلى أن ينفذ Mohamed المسار (docs/02) */
export interface AuditEntry {
  id: string;
  createdAt: string;
  actorType: "user" | "customer" | "system";
  actorName: string;
  action: string;
  target: string;
  ip?: string;
}

export const getStoreAudit = (storeId: string) => request<AuditEntry[]>(`/stores/${storeId}/audit-logs`);

/** النقطة فاصل مفاتيح في i18next، فتُستبدل */
export const actionKey = (action: string) => `audit.actions.${action.replaceAll(".", "_")}`;
