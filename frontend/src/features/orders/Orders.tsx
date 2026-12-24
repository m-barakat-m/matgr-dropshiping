"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store, type OrderStatus } from "@/features/dashboard/sample";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { filterOrders } from "./filter";
import { orders, type Order } from "./sample";

const statuses: OrderStatus[] = ["pending", "shipped", "delivered", "cancelled"];
const tones: Record<OrderStatus, BadgeTone> = {
  pending: "warning", shipped: "neutral", delivered: "success", cancelled: "danger",
};

export function Orders() {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState({ status: "", from: "", to: "" });
  const locale = `${i18n.language}-u-nu-latn`;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: store.currency });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const locked = orders.filter((order) => !order.customer).length;

  const columns: Column<Order>[] = [
    { key: "number", header: t("orders.number"), value: (row) => row.id },
    { key: "date", header: t("orders.date"), value: (row) => row.date, render: (row) => date.format(new Date(row.date)) },
    {
      key: "customer",
      header: t("orders.customer"),
      value: (row) => row.customer ? `${row.customer.name} ${row.customer.phone}` : t("orders.locked"),
      render: (row) => row.customer ? (
        <span className="flex flex-col">
          <span>{row.customer.name}</span>
          <span dir="ltr" className="text-start text-sm text-muted">{row.customer.phone}</span>
        </span>
      ) : <Badge tone="warning">{t("orders.locked")}</Badge>,
    },
    { key: "total", header: t("orders.total"), value: (row) => row.total, render: (row) => money.format(row.total) },
    {
      key: "status",
      header: t("orders.status.label"),
      value: (row) => t(`orders.status.${row.status}`),
      render: (row) => <Badge tone={tones[row.status]}>{t(`orders.status.${row.status}`)}</Badge>,
    },
  ];

  return (
    <DashboardLayout storeName={store.name} requires="orders:read">
      <div className="flex flex-col gap-4 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.orders") }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("nav.orders")}</h1>
          <Badge tone="warning">{t("dashboard.sample")}</Badge>
        </div>
        {locked > 0 && <p className="text-warning">{t("orders.lockedHelp", { count: locked })}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField as="select" label={t("orders.status.label")} value={filter.status}
            onChange={(event) => setFilter({ ...filter, status: event.target.value })}
            options={[{ value: "", label: t("orders.all") }, ...statuses.map((value) => ({ value, label: t(`orders.status.${value}`) }))]} />
          <FormField type="date" label={t("orders.from")} value={filter.from}
            onChange={(event) => setFilter({ ...filter, from: event.target.value })} />
          <FormField type="date" label={t("orders.to")} value={filter.to}
            onChange={(event) => setFilter({ ...filter, to: event.target.value })} />
        </div>
        <DataTable caption={t("nav.orders")} columns={columns} rows={filterOrders(orders, filter)} rowKey={(row) => row.id} />
      </div>
    </DashboardLayout>
  );
}
