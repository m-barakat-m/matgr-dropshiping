import type { CustomerHistory } from "./reliability";

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "returned" | "cancelled";

export interface Order {
  id: string;
  date: string;
  total: number;
  status: OrderStatus;
  /** null للطلب المحجوب: الخادم لا يرسل بيانات العميل (docs/10) */
  customer: { name: string; phone: string; history: CustomerHistory } | null;
}

/** بيانات تجريبية للتصميم إلى أن تتوفر عقود الطلبات */
const customer = (name: string, phone: string, confirmed: number, unconfirmed: number, received: number, refused: number) =>
  ({ name, phone, history: { confirmed, unconfirmed, received, refused } });

export const orders: Order[] = [
  { id: "1065", date: "2026-12-24", total: 620, status: "pending", customer: null },
  { id: "1064", date: "2026-12-23", total: 850, status: "pending", customer: customer("Ahmed Ali", "01000000001", 6, 0, 5, 0) },
  { id: "1063", date: "2026-12-22", total: 1240, status: "shipped", customer: customer("Mona Samir", "01000000002", 4, 1, 3, 1) },
  { id: "1062", date: "2026-12-20", total: 430, status: "delivered", customer: customer("Youssef Adel", "01000000003", 0, 0, 0, 0) },
  { id: "1061", date: "2026-12-18", total: 990, status: "returned", customer: customer("Sara Nabil", "01000000004", 3, 2, 1, 2) },
  { id: "1060", date: "2026-12-15", total: 275, status: "cancelled", customer: customer("Omar Fathy", "01000000005", 1, 3, 1, 0) },
];
