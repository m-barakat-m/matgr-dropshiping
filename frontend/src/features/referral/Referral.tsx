"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { getReferral, type Commission } from "./api";
import { sampleReferral } from "./sample";

function ReferralContent() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId, getReferral, sampleReferral);

  if (failure) return <ErrorState onRetry={reload} />;
  if (!data) return <LoadingState />;

  const date = new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, { dateStyle: "medium", timeZone: "Africa/Cairo" });
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: "EGP" });
  const columns: Column<Commission>[] = [
    { key: "date", header: t("referral.date"), value: (row) => row.createdAt, render: (row) => date.format(new Date(row.createdAt)) },
    { key: "amount", header: t("wallet.amount"), value: (row) => Number(row.amount), render: (row) => money.format(Number(row.amount)) },
    {
      key: "paid",
      header: t("orders.status.label"),
      value: (row) => t(row.paidAt ? "referral.paid" : "referral.unpaid"),
      render: (row) => (
        <Badge tone={row.paidAt ? "success" : "warning"}>{t(row.paidAt ? "referral.paid" : "referral.unpaid")}</Badge>
      ),
    },
  ];

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast(t("referral.copied"), "success");
    } catch {
      toast(t("referral.copyFailed"), "danger");
    }
  }

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.referral") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.referral")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <p className="text-muted">{t("referral.help")}</p>
      <div className="flex max-w-2xl flex-col gap-3 rounded-lg border border-line p-4">
        <FormField readOnly dir="ltr" label={t("referral.link")} value={data.url} onFocus={(event) => event.target.select()} />
        <p>{t("referral.code")}: <span dir="ltr" className="font-bold">{data.code}</span></p>
        <Button onClick={() => void copy(data.url)}>{t("referral.copy")}</Button>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("referral.commissions")}</h2>
        <DataTable caption={t("referral.commissions")} columns={columns} rows={data.commissions}
          rowKey={(row) => `${row.createdAt}-${data.commissions.indexOf(row)}`} />
      </section>
    </div>
  );
}

export function Referral() {
  return (
    <DashboardLayout storeName={store.name} ownerOnly>
      <ReferralContent />
    </DashboardLayout>
  );
}
