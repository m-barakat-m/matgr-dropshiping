import type { Order, OrderStatus } from "@/features/orders/model";

const lost: OrderStatus[] = ["cancelled", "returned", "refunded"];

/** التواريخ بصيغة YYYY-MM-DD، والقيمة الفارغة تعني بلا حد */
export function inRange(orders: Order[], from: string, to: string): Order[] {
  return orders.filter((order) => {
    const day = order.createdAt.slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  });
}

export function summarize(orders: Order[]) {
  const counted = orders.filter((order) => !lost.includes(order.status));
  const sales = counted.reduce((sum, order) => sum + Number(order.total), 0);
  const byStatus = new Map<OrderStatus, number>();
  for (const order of orders) byStatus.set(order.status, (byStatus.get(order.status) ?? 0) + 1);
  const delivered = byStatus.get("delivered") ?? 0;
  const closed = delivered + (byStatus.get("returned") ?? 0);
  return {
    orders: orders.length,
    sales,
    average: counted.length ? sales / counted.length : 0,
    /** null حين لا يوجد طلب مستلم أو مرتجع */
    deliveryRate: closed ? delivered / closed : null,
    statuses: [...byStatus].map(([status, count]) => ({ status, count })),
  };
}

/** بلا بيانات عملاء، فلا يخرج من الملف ما يخصهم */
export function toCsv(orders: Order[]): string {
  const rows = orders.map((order) => [order.number, order.createdAt.slice(0, 10), order.status, order.total, order.currency].join(","));
  return ["number,date,status,total,currency", ...rows].join("\r\n");
}
