import type { CustomerHistory } from "./reliability";

/** حسب docs/02 — Orders */
export const statuses = [
  "pending", "confirmed", "processing", "shipped", "delivered", "returned", "cancelled", "refunded",
] as const;
export type OrderStatus = (typeof statuses)[number];

export interface Order {
  id: string;
  number: number;
  status: OrderStatus;
  isLocked: boolean;
  /** نص عشري مثل "150.00" */
  total: string;
  currency: string;
  createdAt: string;
  /** null للمحجوب. history ليس في العقود بعد (طُلب من Mohamed) */
  customer: { name: string; phone: string; history?: CustomerHistory } | null;
}

export interface OrderFilter {
  status: string;
  from: string;
  to: string;
}

export const cancelActors = ["customer", "merchant"] as const;
/** unreachable وحده موثق في العقود، والباقي مقترح */
export const cancelReasons = ["unreachable", "customer_request", "out_of_stock", "other"] as const;

export interface StatusChange {
  status: OrderStatus;
  cancelledBy?: (typeof cancelActors)[number];
  cancelReason?: (typeof cancelReasons)[number];
}

/** نسخة من backend/src/orders/orders.ts (Mohamed). الخادم هو من يفرضها */
const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["refunded"],
  returned: ["refunded"],
  cancelled: [],
  refunded: [],
};

export const nextStatuses = (current: OrderStatus, canCancel: boolean) =>
  transitions[current].filter((status) => status !== "cancelled" || canCancel);

/** اليوم بتوقيت القاهرة بصيغة YYYY-MM-DD */
export const cairoDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(iso));
