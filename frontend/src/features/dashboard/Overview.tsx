"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable, type Column } from "@/widgets/DataTable";
import { StatCard } from "@/widgets/StatCard";
import { Tabs } from "@/widgets/Tabs";
import { DashboardLayout } from "./DashboardLayout";
import { SalesChart } from "./SalesChart";
import { orders, sales, stats, store, type OrderStatus } from "./sample";

const tones: Record<OrderStatus, BadgeTone> = {
  pending: "warning",
  shipped: "neutral",
  delivered: "success",
  cancelled: "danger",
};

type Order = (typeof orders)[number];

export function Overview() {
  const { t, i18n } = useTranslation();
  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency: store.currency, maximumFractionDigits: 0 }),
    [locale],
  );
  const columns = useMemo<Column<Order>[]>(
    () => [
      { key: "id", header: t("orders.number"), value: (row) => row.id },
      { key: "customer", header: t("orders.customer"), value: (row) => row.customer },
      { key: "total", header: t("orders.total"), value: (row) => row.total, render: (row) => money.format(row.total) },
      {
        key: "status",
        header: t("orders.status.label"),
        value: (row) => t(`orders.status.${row.status}`),
        render: (row) => <Badge tone={tones[row.status]}>{t(`orders.status.${row.status}`)}</Badge>,
      },
    ],
    [t, money],
  );

  return (
    <DashboardLayout storeName={store.name}>
      <main className="flex flex-col gap-6 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("app.name") }, { label: t("nav.overview") }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("nav.overview")}</h1>
          <Badge tone="warning">{t("dashboard.sample")}</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard
              key={stat.key}
              label={t(`stats.${stat.key}`)}
              value={(stat.money ? money : number).format(stat.value)}
              trend={"trend" in stat ? stat.trend : undefined}
            />
          ))}
        </div>
        <section className="rounded-lg border border-line p-4">
          <p id="usage">{t("dashboard.usage", { used: store.ordersUsed, total: store.ordersFree })}</p>
          <div
            role="progressbar"
            aria-labelledby="usage"
            aria-valuenow={store.ordersUsed}
            aria-valuemin={0}
            aria-valuemax={store.ordersFree}
            className="mt-2 h-3 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full bg-primary" style={{ width: `${(store.ordersUsed / store.ordersFree) * 100}%` }} />
          </div>
        </section>
        <section className="rounded-lg border border-line p-4">
          <h2 className="mb-2 text-xl font-bold">{t("stats.sales")}</h2>
          <Tabs
            label={t("stats.sales")}
            items={(["week", "month"] as const).map((period) => ({
              key: period,
              title: t(`dashboard.${period}`),
              content: <SalesChart values={sales[period]} format={(value) => money.format(value)} />,
            }))}
          />
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("dashboard.recentOrders")}</h2>
          <DataTable caption={t("dashboard.recentOrders")} columns={columns} rows={orders} rowKey={(row) => row.id} />
        </section>
      </main>
    </DashboardLayout>
  );
}
