import type { Order } from "./sample";

export interface OrderFilter {
  status: string;
  from: string;
  to: string;
}

/** التواريخ بصيغة YYYY-MM-DD فتُقارن كنصوص، والحدّان مشمولان */
export function filterOrders(orders: Order[], { status, from, to }: OrderFilter) {
  return orders.filter((order) =>
    (!status || order.status === status) && (!from || order.date >= from) && (!to || order.date <= to));
}
