"use client";

import { useTranslation } from "react-i18next";
import { Performance } from "@/features/analytics/Performance";
import { orderColumns } from "@/features/orders/columns";
import { orders } from "@/features/orders/sample";
import { API_URL } from "@/lib/api";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable } from "@/widgets/DataTable";
import { StatCard } from "@/widgets/StatCard";
import { DashboardLayout } from "./DashboardLayout";
import { counts, store } from "./sample";

export function Overview() {
  const { t, i18n } = useTranslation();
  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: store.currency, maximumFractionDigits: 0 });
  const columns = orderColumns(t, locale);

  return (
    <DashboardLayout storeName={store.name}>
      <div className="flex flex-col gap-6 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("app.name") }, { label: t("nav.overview") }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("nav.overview")}</h1>
          {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        </div>
        <Performance currency={store.currency} />
        {/* ما يلي لم يُربط بعد */}
        {API_URL && <div><Badge tone="warning">{t("dashboard.sample")}</Badge></div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <StatCard label={t("stats.products")} value={number.format(counts.products)} />
          <StatCard label={t("stats.wallet")} value={money.format(counts.wallet)} />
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
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("dashboard.recentOrders")}</h2>
          <DataTable caption={t("dashboard.recentOrders")} columns={columns} rows={orders.slice(0, 5)} rowKey={(row) => row.id} />
        </section>
      </div>
    </DashboardLayout>
  );
}
