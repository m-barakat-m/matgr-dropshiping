import type { AuditEntry } from "./model";

export const auditEntries: AuditEntry[] = [
  { id: "a1", createdAt: "2026-12-28T09:40:00Z", actorType: "user", actorName: "Mona Adel", action: "order.status_changed", target: "#1042", ip: "41.33.10.4" },
  { id: "a2", createdAt: "2026-12-27T17:05:00Z", actorType: "user", actorName: "Ahmed Samir", action: "product.updated", target: "cotton-t-shirt", ip: "156.200.8.12" },
  { id: "a3", createdAt: "2026-12-27T11:20:00Z", actorType: "user", actorName: "Ahmed Samir", action: "member.invited", target: "sara@example.com", ip: "156.200.8.12" },
  { id: "a4", createdAt: "2026-12-26T21:00:00Z", actorType: "system", actorName: "", action: "credit_limit.updated", target: "500" },
];
