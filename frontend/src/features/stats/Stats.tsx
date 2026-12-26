"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions } from "@/features/dashboard/DashboardLayout";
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
import { inRange, summarize, toCsv } from "./model";

function download(csv: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "orders.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function StatsContent() {
  const { t, i18n } = useTranslation();
  const exportable = can(usePermissions(), "stats:export");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: store.currency, maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const selected = inRange(orders, from, to);
  const summary = summarize(selected);
  const cards = [
    { key: "orders", value: number.format(summary.orders) },
    { key: "sales", value: money.format(summary.sales) },
    { key: "average", value: money.format(summary.average) },
    { key: "deliveryRate", value: summary.deliveryRate === null ? "-" : percent.format(summary.deliveryRate) },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.stats") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.stats")}</h1>
        <Badge tone="warning">{t("dashboard.sample")}</Badge>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <FormField type="date" label={t("statsPage.from")} value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
        <FormField type="date" label={t("statsPage.to")} value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
        {exportable && (
          <Button variant="secondary" disabled={!selected.length} onClick={() => download(toCsv(selected))}>
            {t("statsPage.export")}
          </Button>
        )}
      </div>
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
