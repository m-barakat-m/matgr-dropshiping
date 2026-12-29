import type { OrderRecord, Status } from './orders.ts';

const LOST: readonly Status[] = ['cancelled', 'returned', 'refunded'];

export function summarize(orders: readonly OrderRecord[]) {
  const counted = orders.filter((o) => !LOST.includes(o.status));
  const sales = counted.reduce((sum, o) => sum + Math.round(Number(o.total) * 1000), 0) / 1000;
  const byStatus = new Map<Status, number>();
  for (const order of orders) byStatus.set(order.status, (byStatus.get(order.status) ?? 0) + 1);
  const delivered = byStatus.get('delivered') ?? 0;
  const closed = delivered + (byStatus.get('returned') ?? 0);
  return {
    orders: orders.length,
    sales,
    average: counted.length ? Math.round((sales / counted.length) * 100) / 100 : 0,
    deliveryRate: closed ? delivered / closed : null,
    statuses: [...byStatus].map(([status, count]) => ({ status, count })),
  };
}
