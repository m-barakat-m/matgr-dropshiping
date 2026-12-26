"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { couponStatus, emptyDraft, invalidFields, type Coupon, type CouponDraft } from "./model";
import { sampleCoupons } from "./sample";

const tones = { active: "success", stopped: "neutral", expired: "danger", usedUp: "warning" } as const;

function CouponsContent() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [draft, setDraft] = useState<CouponDraft>(emptyDraft);
  const [submitted, setSubmitted] = useState(false);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
  const locale = `${i18n.language}-u-nu-latn`;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: store.currency });
  const invalid = submitted ? invalidFields(draft, sampleCoupons, today) : [];
  const error = (field: keyof CouponDraft) => (invalid.includes(field) ? t(`coupons.errors.${field}`) : undefined);
  const change = (patch: Partial<CouponDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const columns: Column<Coupon>[] = [
    { key: "code", header: t("coupons.code"), value: (row) => row.code },
    { key: "value", header: t("coupons.value"), value: (row) => row.value,
      render: (row) => (row.type === "percent" ? `${row.value}%` : money.format(row.value)) },
    { key: "minSubtotal", header: t("coupons.minSubtotal"), value: (row) => row.minSubtotal,
      render: (row) => money.format(row.minSubtotal) },
    { key: "used", header: t("coupons.used"), value: (row) => row.usedCount,
      render: (row) => (row.maxUses === null ? row.usedCount : `${row.usedCount} / ${row.maxUses}`) },
    { key: "status", header: t("coupons.status"), value: (row) => t(`coupons.statuses.${couponStatus(row, today)}`),
      render: (row) => {
        const status = couponStatus(row, today);
        return <Badge tone={tones[status]}>{t(`coupons.statuses.${status}`)}</Badge>;
      } },
  ];

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalidFields(draft, sampleCoupons, today).length) return;
    // الحفظ بلا عقد بعد
    toast(t("coupons.notSaved"), "danger");
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.coupons") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.coupons")}</h1>
        <Badge tone="warning">{t("dashboard.sample")}</Badge>
      </div>
      <DataTable caption={t("nav.coupons")} columns={columns} rows={sampleCoupons} rowKey={(row) => row.code} />
      <form noValidate onSubmit={submit} aria-labelledby="new-coupon" className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2">
        <h2 id="new-coupon" className="text-xl font-bold sm:col-span-2">{t("coupons.add")}</h2>
        <FormField required dir="ltr" label={t("coupons.code")} value={draft.code} error={error("code")}
          onChange={(event) => change({ code: event.target.value })} />
        <FormField as="select" label={t("coupons.type")} value={draft.type}
          options={[{ value: "percent", label: t("coupons.percent") }, { value: "fixed", label: t("coupons.fixed") }]}
          onChange={(event) => change({ type: event.target.value as Coupon["type"] })} />
        <FormField required type="number" min="0" step="0.001" label={t("coupons.value")} value={draft.value}
          error={error("value")} onChange={(event) => change({ value: event.target.value })} />
        <FormField type="number" min="0" step="0.001" label={t("coupons.minSubtotal")} value={draft.minSubtotal}
          error={error("minSubtotal")} onChange={(event) => change({ minSubtotal: event.target.value })} />
        <FormField type="number" min="1" step="1" label={t("coupons.maxUses")} value={draft.maxUses}
          error={error("maxUses")} onChange={(event) => change({ maxUses: event.target.value })} />
        <FormField type="date" min={today} label={t("coupons.endsAt")} value={draft.endsAt}
          error={error("endsAt")} onChange={(event) => change({ endsAt: event.target.value })} />
        <Button type="submit" className="sm:col-span-2">{t("common.save")}</Button>
      </form>
    </div>
  );
}

export function Coupons() {
  return (
    <DashboardLayout storeName={store.name} requires="coupons:manage">
      <CouponsContent />
    </DashboardLayout>
  );
}
