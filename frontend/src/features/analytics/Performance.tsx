"use client";

import { useMemo, useState } from "react";
import { useStoreId } from "@/features/dashboard/DashboardLayout";
import { ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { useTranslation } from "react-i18next";
import { AxisChart } from "@/widgets/charts/AxisChart";
import { BarList } from "@/widgets/charts/BarList";
import { SegmentedControl } from "@/widgets/SegmentedControl";
import { StatCard } from "@/widgets/StatCard";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { Tabs } from "@/widgets/Tabs";
import { average, change, deliveryRate, periods, type Period } from "./model";
import { loadReport, sampleReport, type Report } from "./report";

export function Performance({ currency }: { currency: string }) {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>("week");
  const storeId = useStoreId();
  const sample = useMemo(() => sampleReport(period), [period]);
  const { data, failure, reload } = useResource(storeId && `${storeId}|${period}`, loadReport, sample);
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";

  return (
    <div className="flex flex-col gap-6">
      <SegmentedControl label={t("analytics.period")} value={period} onChange={setPeriod}
        options={periods.map((value) => ({ value, label: t(`analytics.periods.${value}`) }))} />
      {unavailable ? <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("analytics.unavailable")}</p>
        : failure ? <ErrorState onRetry={reload} />
        : data?.period !== period ? <LoadingState />
        : <ReportView report={data} currency={currency} />}
    </div>
  );
}

function ReportView({ report, currency }: { report: Report; currency: string }) {
  const { t, i18n } = useTranslation();
  const { period, buckets, now, before, range } = report;

  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const signed = new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero" });
  const points = new Intl.NumberFormat(locale, { signDisplay: "exceptZero", maximumFractionDigits: 1 });

  const dates = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  // لا formatRange: يضع شرطة طويلة
  const last = new Date(range.to.getTime() - 1);
  const compared = t(`analytics.comparedTo.${period}`, {
    range: period === "today" ? dates.format(range.from)
      : t("analytics.range", { from: dates.format(range.from), to: dates.format(last) }),
  });
  const bucketLabel = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    ...(period === "today" ? { hour: "numeric" as const }
      : period === "year" ? { month: "short" as const }
      : { day: "numeric" as const, month: "short" as const }),
  });
  const axis = t(`analytics.axis.${period}`);
  const plot = (pick: (bucket: (typeof buckets)[number]) => number) =>
    buckets.map((bucket) => ({ label: bucketLabel.format(bucket.start), value: pick(bucket) }));

  const delta = (current: number, previous: number) => {
    const value = change(current, previous);
    return value === undefined ? undefined : { text: signed.format(value), good: value >= 0 };
  };
  const rate = deliveryRate(now);
  const previousRate = deliveryRate(before);
  const rateDelta = rate === null || previousRate === null ? undefined
    : { text: t("analytics.points", { value: points.format((rate - previousRate) * 100) }), good: rate >= previousRate };

  const localized = (name: string | { ar: string; en: string }) =>
    typeof name === "string" ? name : i18n.language === "ar" ? name.ar : name.en;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("stats.sales")} value={money.format(now.sales)} change={delta(now.sales, before.sales)} comparedTo={compared} />
        <StatCard label={t("stats.orders")} value={number.format(now.orders)} change={delta(now.orders, before.orders)} comparedTo={compared} />
        <StatCard label={t("analytics.average")} value={money.format(average(now))} change={delta(average(now), average(before))} comparedTo={compared} />
        <StatCard label={t("analytics.deliveryRate")} value={rate === null ? "-" : percent.format(rate)} change={rateDelta} comparedTo={compared} />
      </div>

      <section aria-labelledby="performance" className="rounded-lg border border-line p-4">
        <h2 id="performance" className="mb-2 text-xl font-bold">{t("analytics.performance")}</h2>
        <Tabs label={t("analytics.performance")} items={[
          {
            key: "sales",
            title: t("analytics.salesAndOrders"),
            content: (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-muted">{t("analytics.salesHint")}</p>
                <AxisChart kind="line" title={t("analytics.ordersCount")} axis={axis} points={plot((b) => b.orders)} format={(v) => number.format(v)} />
                <AxisChart kind="bar" title={t("analytics.salesValue")} axis={axis} points={plot((b) => b.sales)} format={(v) => money.format(v)} />
              </div>
            ),
          },
          {
            key: "average",
            title: t("analytics.average"),
            content: <AxisChart kind="line" title={t("analytics.average")} axis={axis} points={plot((b) => Math.round(average(b)))} format={(v) => money.format(v)} />,
          },
          {
            key: "delivery",
            title: t("analytics.deliveryAndReturns"),
            content: (
              <div className="grid gap-4 lg:grid-cols-2">
                <AxisChart kind="bar" title={t("orders.status.delivered")} axis={axis} points={plot((b) => b.delivered)} format={(v) => number.format(v)} />
                <AxisChart kind="bar" title={t("orders.status.returned")} axis={axis} points={plot((b) => b.returned)} format={(v) => number.format(v)} />
              </div>
            ),
          },
        ]} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <BarList title={t("analytics.byStatus")} items={report.statuses.map((i) => ({ label: t(`orders.status.${i.status}`), value: i.value }))} />
        <BarList title={t("analytics.topProducts")} items={report.products.map((i) => ({ label: localized(i.name), value: i.value }))} />
        <BarList title={t("analytics.byGovernorate")} items={report.governorates.map((i) => ({ label: localized(i.name), value: i.value }))} />
        <BarList title={t("analytics.byPayment")} items={report.payments.map((i) => ({ label: t(`analytics.payment.${i.method}`, { defaultValue: i.method }), value: i.value }))} />
        <BarList title={t("analytics.customers")} items={report.customers.map((i) => ({ label: t(`analytics.customer.${i.kind}`), value: i.value }))} />
      </div>
    </div>
  );
}
