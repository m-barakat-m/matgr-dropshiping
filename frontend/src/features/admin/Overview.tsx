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

function changeOf(growthValue: number | null) {
  if (growthValue === null) return undefined;
  return { text: `${growthValue >= 0 ? "+" : ""}${growthValue.toFixed(1)}%`, good: growthValue >= 0 };
}

export function Overview() {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState<AdminPeriod>("month");
  const { data, failure, loading, reload } = useAdminResource<AdminStats>(`/admin/stats?period=${period}`);

  const currentOrders = data ? sum(data.current, "orders") : 0;
  const previousOrders = data ? sum(data.previous, "orders") : 0;
  const currentSales = data ? sum(data.current, "sales") : 0;
  const previousSales = data ? sum(data.previous, "sales") : 0;

  return (
    <AdminLayout title={t("admin.nav.overview")} description={t("admin.overview.description")}>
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
      ) : data ? (
        <>
          <section aria-label={t("admin.overview.metrics")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t("admin.overview.sales")}
              value={formatMoney(currentSales, i18n.language)}
              change={changeOf(growth(currentSales, previousSales))}
              comparedTo={t("admin.overview.compared")}
            />
            <StatCard
              label={t("admin.overview.orders")}
              value={formatCount(currentOrders, i18n.language)}
              change={changeOf(growth(currentOrders, previousOrders))}
              comparedTo={t("admin.overview.compared")}
            />
            <StatCard
              label={t("admin.overview.merchants")}
              value={formatCount(data.merchantsCount, i18n.language)}
            />
            <StatCard
              label={t("admin.overview.stores")}
              value={formatCount(data.storesCount, i18n.language)}
              comparedTo={`${t("admin.overview.activeStores")}: ${formatCount(data.activeStoresCount, i18n.language)} | ${t("admin.overview.suspendedStores")}: ${formatCount(data.suspendedStoresCount, i18n.language)}`}
            />
            <StatCard
              label={t("admin.overview.deliveryRate")}
              value={data.deliveryRate === null ? t("admin.overview.notAvailable") : formatPercent(data.deliveryRate, i18n.language)}
            />
            <StatCard
              label={t("admin.overview.lockedOrders")}
              value={formatCount(data.lockedOrdersCount, i18n.language)}
            />
            <StatCard
              label={t("admin.overview.pendingTopups")}
              value={formatCount(data.pendingTopupsCount, i18n.language)}
              comparedTo={formatMoney(data.pendingTopupsAmount, i18n.language)}
            />
            <StatCard
              label={t("admin.overview.activeSubscriptions")}
              value={formatCount(data.activeSubscriptionsCount, i18n.language)}
            />
          </section>
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-line p-4">
              <AxisChart
                title={t("admin.analytics.sales")}
                kind="bar"
                points={data.current.map((bucket) => ({
                  label: bucketLabel(bucket.start, period),
                  value: bucket.sales,
                }))}
                format={(value) => formatMoney(value, i18n.language)}
                axis={t("admin.analytics.bucket")}
              />
            </div>
            <BarList
              title={t("admin.overview.topStores")}
              items={data.topStores.map((store) => ({ label: store.name, value: store.sales }))}
            />
          </section>
        </>
      ) : null}
    </AdminLayout>
  );
}
