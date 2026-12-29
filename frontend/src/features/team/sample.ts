/** بيانات تجريبية لوضع المعاينة دون خادم */
import { roles } from "@/features/roles/model";
import type { TeamData } from "./api";

export const sampleTeam: TeamData = {
  members: [
    { userId: "u1", name: "Mahmoud Hassan", email: "owner@example.com", roles: ["owner"] },
    { userId: "u2", name: "Nour Adel", email: "nour@example.com", roles: ["products_manager", "data_analyst"] },
    { userId: "u3", name: "Karim Samy", email: "karim@example.com", roles: ["warehouse_staff"] },
  ],
  invitations: [
    { id: "i1", email: "hany@example.com", roles: ["accountant"], expiresAt: "2026-12-30" },
    { id: "i2", email: null, roles: ["viewer"], expiresAt: "2026-12-28" },
  ],
  roles,
};
