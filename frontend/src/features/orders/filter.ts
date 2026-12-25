import { cairoDay, type Order, type OrderFilter } from "./model";

/** للبيانات التجريبية فقط؛ مع الخادم تتم الفلترة هناك. الحدّان مشمولان */
export function filterOrders(orders: Order[], { status, from, to }: OrderFilter) {
  return orders.filter((order) => {
    const day = cairoDay(order.createdAt);
    return (!status || order.status === status) && (!from || day >= from) && (!to || day <= to);
  });
}
