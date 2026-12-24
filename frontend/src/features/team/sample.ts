/** بيانات تجريبية للتصميم إلى أن يعمل خادم الفريق (docs/02 — Store Staff) */
export const roleKeys = [
  "general_manager", "general_supervisor", "supervision_manager", "supervisor", "accounts_manager",
  "accountant", "warehouse_manager", "warehouse_staff", "products_manager", "products_officer",
  "data_analyst", "moderator", "media_buyer", "viewer",
] as const;

export interface Member {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export const members: Member[] = [
  { id: "u1", name: "Mahmoud Hassan", email: "owner@example.com", roles: ["owner"] },
  { id: "u2", name: "Nour Adel", email: "nour@example.com", roles: ["products_manager", "data_analyst"] },
  { id: "u3", name: "Karim Samy", email: "karim@example.com", roles: ["warehouse_staff"] },
];

export const invitations = [
  { id: "i1", email: "hany@example.com", roles: ["accountant"], expiresAt: "2026-12-30" },
  { id: "i2", email: null, roles: ["viewer"], expiresAt: "2026-12-28" },
];
