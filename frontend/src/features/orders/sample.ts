import type { OrderStatus } from "@/features/dashboard/sample";

export interface Order {
  id: string;
  date: string;
  total: number;
  status: OrderStatus;
  /** null للطلب المحجوب: الخادم لا يرسل بيانات العميل (docs/10) */
  customer: { name: string; phone: string } | null;
}

export const orders: Order[] = [
  { id: "1065", date: "2026-12-24", total: 620, status: "pending", customer: null },
  { id: "1064", date: "2026-12-23", total: 850, status: "pending", customer: { name: "Ahmed Ali", phone: "01000000001" } },
  { id: "1063", date: "2026-12-22", total: 1240, status: "shipped", customer: { name: "Mona Samir", phone: "01000000002" } },
  { id: "1062", date: "2026-12-20", total: 430, status: "delivered", customer: { name: "Youssef Adel", phone: "01000000003" } },
  { id: "1061", date: "2026-12-18", total: 990, status: "delivered", customer: { name: "Sara Nabil", phone: "01000000004" } },
  { id: "1060", date: "2026-12-15", total: 275, status: "cancelled", customer: { name: "Omar Fathy", phone: "01000000005" } },
];
