"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AxisChart } from "@/widgets/charts/AxisChart";
import { BarList } from "@/widgets/charts/BarList";
import { SegmentedControl } from "@/widgets/SegmentedControl";
import { StatCard } from "@/widgets/StatCard";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { AdminLayout } from "./AdminLayout";
import { formatCount, formatMoney, formatPercent } from "./format";
import { useAdminResource } from "./hooks";
import { bucketLabel, growth, periods, type AdminPeriod } from "./model";
import type { AdminStats } from "./types";

const sum = (items: AdminStats["current"], field: "orders" | "sales" | "delivered" | "returned") =>
  items.reduce((total, item) => total + item[field], 0);

function changeOf(value: number | null) {
  if (value === null) return undefined;
  return { text: `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`, good: value >= 0 };
}

export function Analytics() {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState<AdminPeriod>("month");
  const { data, failure, loading, reload } = useAdminResource<AdminStats>(`/admin/stats?period=${period}`);

  const current = data ? {
    orders: sum(data.current, "orders"),
    sales: sum(data.current, "sales"),
    delivered: sum(data.current, "delivered"),
    returned: sum(data.current, "returned"),
  } : undefined;
  const previous = data ? {
    orders: sum(data.previous, "orders"),
    sales: sum(data.previous, "sales"),
    delivered: sum(data.previous, "delivered"),
    returned: sum(data.previous, "returned"),
  } : undefined;

  const bucketAxis = t("admin.analytics.bucket");

  return (
    <AdminLayout title={t("admin.nav.analytics")} description={t("admin.analytics.description")}>
      <SegmentedControl
        label={t("analytics.period")}
        value={period}
        onChange={setPeriod}
        options={periods.map((value) => ({ value, label: t(`analytics.periods.${value}`) }))}
      />
      {failure ? (
        <ErrorState onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState />
      ) : data && current && previous ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("admin.overview.sales")} value={formatMoney(current.sales, i18n.language)}
              change={changeOf(growth(current.sales, previous.sales))} comparedTo={t("admin.overview.compared")} />
            <StatCard label={t("admin.overview.orders")} value={formatCount(current.orders, i18n.language)}
              change={changeOf(growth(current.orders, previous.orders))} comparedTo={t("admin.overview.compared")} />
            <StatCard label={t("admin.analytics.delivered")} value={formatCount(current.delivered, i18n.language)}
              change={changeOf(growth(current.delivered, previous.delivered))} comparedTo={t("admin.overview.compared")} />
            <StatCard label={t("admin.analytics.returned")} value={formatCount(current.returned, i18n.language)}
              change={changeOf(growth(current.returned, previous.returned))} comparedTo={t("admin.overview.compared")} />
          </section>
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-line p-4">
              <AxisChart title={t("admin.analytics.sales")} kind="bar"
                points={data.current.map((bucket) => ({ label: bucketLabel(bucket.start, period), value: bucket.sales }))}
                format={(value) => formatMoney(value, i18n.language)} axis={bucketAxis} />
            </div>
            <div className="rounded-lg border border-line p-4">
              <AxisChart title={t("admin.analytics.orders")} kind="line"
                points={data.current.map((bucket) => ({ label: bucketLabel(bucket.start, period), value: bucket.orders }))}
                format={(value) => formatCount(value, i18n.language)} axis={bucketAxis} />
            </div>
            <div className="rounded-lg border border-line p-4">
              <AxisChart title={t("admin.analytics.previousSales")} kind="line"
                points={data.previous.map((bucket) => ({ label: bucketLabel(bucket.start, period), value: bucket.sales }))}
                format={(value) => formatMoney(value, i18n.language)} axis={bucketAxis} />
            </div>
            <div className="rounded-lg border border-line p-4">
              <AxisChart title={t("admin.analytics.previousOrders")} kind="line"
                points={data.previous.map((bucket) => ({ label: bucketLabel(bucket.start, period), value: bucket.orders }))}
                format={(value) => formatCount(value, i18n.language)} axis={bucketAxis} />
            </div>
            <BarList
              title={t("admin.analytics.statuses")}
              items={data.statuses.map((item) => ({
                label: t(`orders.status.${item.status}`, { defaultValue: item.status }),
                value: item.count,
              }))}
            />
            <BarList
              title={t("admin.analytics.topStores")}
              items={data.topStores.map((store) => ({ label: store.name, value: store.sales }))}
            />
          </section>
          <section className="rounded-lg border border-line p-4">
            <h2 className="mb-3 font-bold">{t("admin.analytics.serviceLevel")}</h2>
            <p className="text-muted">
              {t("admin.overview.deliveryRate")}:{" "}
              {data.deliveryRate === null ? t("admin.overview.notAvailable") : formatPercent(data.deliveryRate, i18n.language)}
            </p>
          </section>
        </>
      ) : null}
    </AdminLayout>
  );
}
