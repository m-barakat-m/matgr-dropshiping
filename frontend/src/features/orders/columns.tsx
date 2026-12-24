import type { TFunction } from "i18next";
import type { Column } from "@/widgets/DataTable";
import { CustomerCell, ReliabilityIndicator, StatusBadge } from "./OrderCells";
import { reliability } from "./reliability";
import type { Order } from "./sample";

/** أعمدة الطلبات المشتركة بين صفحة الطلبات والنظرة العامة */
export function orderColumns(t: TFunction, money: Intl.NumberFormat): Column<Order>[] {
  return [
    { key: "number", header: t("orders.number"), value: (row) => row.id },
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
      value: (row) => (row.customer && reliability(row.customer.history).score) ?? -1,
      render: (row) => row.customer ? <ReliabilityIndicator history={row.customer.history} /> : "—",
    },
    { key: "total", header: t("orders.total"), value: (row) => row.total, render: (row) => money.format(row.total) },
    {
      key: "status",
      header: t("orders.status.label"),
      value: (row) => t(`orders.status.${row.status}`),
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];
}
