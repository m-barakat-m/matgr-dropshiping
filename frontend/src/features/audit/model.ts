import { request } from "@/lib/api";

/** الخادم يعيد actorId حالياً، والاسم وعنوان IP اختياريان */
export interface AuditEntry {
  id: string;
  createdAt: string;
  actorType?: "user" | "customer" | "system";
  actorId?: string;
  actorName?: string;
  action: string;
  target: string;
  ip?: string;
}

export const getStoreAudit = (storeId: string) => request<AuditEntry[]>(`/stores/${storeId}/audit-logs`);

/** النقطة فاصل مفاتيح في i18next، فتُستبدل */
export const actionKey = (action: string) => `audit.actions.${action.replaceAll(".", "_")}`;
