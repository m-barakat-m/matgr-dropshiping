"use client";

import { useState } from "react";
import { errorKey } from "@/features/auth/errors";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { StatusBadge } from "@/features/orders/OrderCells";
import { orders } from "@/features/orders/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { DataTable } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { StatCard } from "@/widgets/StatCard";
import { ApiError } from "@/lib/api";
import { downloadCsv } from "@/lib/download";
import { useResource } from "@/lib/useResource";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { exportOrders, loadSummary } from "./api";
import { inRange, summarize, toCsv } from "./model";

function StatsContent() {
  const { t, i18n } = useTranslation();
  const exportable = can(usePermissions(), "stats:export");
  const storeId = useStoreId();
  const toast = useToast();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: store.currency, maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const selected = inRange(orders, from, to);
  const { data: summary, failure, reload } = useResource(storeId && `${storeId}|${from}|${to}`, loadSummary, summarize(selected));
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";
  const cards = !summary ? [] : [
    { key: "orders", value: number.format(summary.orders) },
    { key: "sales", value: money.format(summary.sales) },
    { key: "average", value: money.format(summary.average) },
    { key: "deliveryRate", value: summary.deliveryRate === null ? "-" : percent.format(summary.deliveryRate) },
  ];

  async function download() {
    try {
      downloadCsv("orders.csv", storeId ? await exportOrders(storeId, from, to) : toCsv(selected));
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.stats") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.stats")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <FormField type="date" label={t("statsPage.from")} value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
        <FormField type="date" label={t("statsPage.to")} value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
        {exportable && (
          <Button variant="secondary" disabled={!summary?.orders} onClick={() => void download()}>
            {t("statsPage.export")}
          </Button>
        )}
      </div>
      {unavailable ? <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("statsPage.unavailable")}</p>
        : failure ? <ErrorState onRetry={reload} />
        : !summary ? <LoadingState /> : (
        <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => <StatCard key={card.key} label={t(`statsPage.${card.key}`)} value={card.value} />)}
        </div>
        {summary.statuses.length ? (
          <DataTable
            caption={t("statsPage.byStatus")}
            columns={[
              { key: "status", header: t("statsPage.status"), value: (row) => row.status, render: (row) => <StatusBadge status={row.status} /> },
              { key: "count", header: t("statsPage.orders"), value: (row) => row.count, render: (row) => number.format(row.count) },
            ]}
            rows={summary.statuses}
            rowKey={(row) => row.status}
          />
        ) : (
          <p role="status" className="text-muted">{t("statsPage.empty")}</p>
        )}
        </>
      )}
    </div>
  );
}

export function Stats() {
  return (
    <DashboardLayout storeName={store.name} requires="stats:read">
      <StatsContent />
    </DashboardLayout>
  );
}
