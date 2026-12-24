"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { orderColumns } from "./columns";
import { filterOrders } from "./filter";
import { statuses } from "./OrderCells";
import { orders, type Order } from "./sample";

export function Orders() {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState({ status: "", from: "", to: "" });
  const locale = `${i18n.language}-u-nu-latn`;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: store.currency });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const locked = orders.filter((order) => !order.customer).length;

  const [number, ...rest] = orderColumns(t, money);
  const columns: Column<Order>[] = [
    number!,
    { key: "date", header: t("orders.date"), value: (row) => row.date, render: (row) => date.format(new Date(row.date)) },
    ...rest,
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
        <p className="text-sm text-muted">{t("reliability.help")}</p>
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
