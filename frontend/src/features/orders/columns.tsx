import type { TFunction } from "i18next";
import Link from "next/link";
import type { Column } from "@/widgets/DataTable";
import { CustomerCell, ReliabilityIndicator, StatusBadge } from "./OrderCells";
import { reliability } from "./reliability";
import type { Order } from "./model";

/** أعمدة الطلبات المشتركة بين صفحة الطلبات والنظرة العامة */
export function orderColumns(t: TFunction, locale: string): Column<Order>[] {
  return [
    {
      key: "number",
      header: t("orders.number"),
      value: (row) => row.number,
      render: (row) => (
        <Link href={`/dashboard/orders/${row.id}`} className="inline-flex min-h-11 min-w-11 items-center underline"
          aria-label={t("orders.details.title", { number: row.number })}>
          {row.number}
        </Link>
      ),
    },
    {
      key: "customer",
      header: t("orders.customer"),
      value: (row) => row.customer ? `${row.customer.name} ${row.customer.phone}` : t("orders.locked"),
      render: (row) => <CustomerCell customer={row.customer} />,
    },
    {
      key: "reliability",
      header: t("reliability.title"),
      // -1: عميل جديد أو طلب محجوب
      value: (row) => (row.customer?.history && reliability(row.customer.history).score) ?? -1,
      render: (row) => row.customer?.history ? <ReliabilityIndicator history={row.customer.history} /> : "—",
    },
    {
      key: "total",
      header: t("orders.total"),
      value: (row) => Number(row.total),
      render: (row) => new Intl.NumberFormat(locale, { style: "currency", currency: row.currency }).format(Number(row.total)),
    },
    {
      key: "status",
      header: t("orders.status.label"),
      value: (row) => t(`orders.status.${row.status}`),
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];
}
