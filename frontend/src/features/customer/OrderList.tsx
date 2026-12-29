import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/features/orders/OrderCells";
import { Timeline } from "@/features/tracking/Timeline";
import type { CustomerOrder } from "./api";

export function OrderList({ orders }: { orders: CustomerOrder[] }) {
  const { t, i18n } = useTranslation();
  const locale = `${i18n.language}-u-nu-latn`;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

  if (orders.length === 0) return <p className="text-muted">{t("customer.noOrders")}</p>;

  return (
    <ul className="flex flex-col gap-3">
      {orders.map((order) => (
        <li key={order.id} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{t("tracking.order", { number: order.number })}</h3>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-sm text-muted">
            {date.format(new Date(order.createdAt))}
            <br />
            {t("orders.total")}: {new Intl.NumberFormat(locale, { style: "currency", currency: order.currency }).format(Number(order.total))}
          </p>
          <details>
            <summary className="min-h-11 cursor-pointer content-center underline">
              {t("customer.details", { number: order.number })}
            </summary>
            <div className="pt-3">
              <Timeline steps={order.steps} date={date} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
