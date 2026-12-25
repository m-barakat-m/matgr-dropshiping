"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, useIsOwner, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getAccount, subscribe, type Plan } from "./api";
import { sampleAccount } from "./sample";

function PlansContent() {
  const { t, i18n } = useTranslation();
  const storeId = useStoreId();
  const owner = useIsOwner();
  const { data, failure, reload } = useResource(storeId, getAccount, sampleAccount);
  const { busy, run } = useAction(storeId, reload);
  const [confirming, setConfirming] = useState(false);

  if (failure) return <ErrorState onRetry={reload} />;
  if (!data) return <LoadingState />;

  const { plans, subscription } = data;
  const current = subscription?.planKey ?? "free";
  const locale = `${i18n.language}-u-nu-latn`;
  const price = (value: Plan["priceUsd"], currency: string) =>
    value === null ? null : new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Cairo" }).format(new Date(value));

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.plans") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.plans")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <p className="text-muted">
        {subscription ? t("plans.endsAt", { date: date(subscription.endsAt) }) : t("plans.none")}
      </p>
      <ul className="grid max-w-3xl gap-3 sm:grid-cols-2">
        {plans.map((plan) => (
          <li key={plan.key} className="flex flex-col gap-3 rounded-lg border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{t(`plans.names.${plan.key}`, { defaultValue: plan.key })}</h2>
              {plan.key === current && <Badge tone="success">{t("plans.current")}</Badge>}
            </div>
            <p className="text-2xl font-bold">{price(plan.priceUsd, "USD")}</p>
            {Number(plan.priceUsd) > 0 && <p className="text-muted">{price(plan.priceEgp, "EGP")} · {t("plans.monthly")}</p>}
            <p>{t(`plans.descriptions.${plan.key}`, { defaultValue: "" })}</p>
            {plan.key === "unlimited" && owner && (
              <Button disabled={busy} onClick={() => setConfirming(true)}>
                {t(plan.key === current ? "plans.renew" : "plans.subscribe")}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p className="text-muted">{t(owner ? "plans.manual" : "plans.ownerOnly")}</p>
      <Link href="/dashboard/wallet" className="underline">{t("wallet.topup")}</Link>
      <ConfirmDialog open={confirming} title={t("plans.subscribe")} message={t("plans.confirm")}
        onClose={() => setConfirming(false)}
        onConfirm={() => void run(subscribe, () => setConfirming(false))} />
    </div>
  );
}

export function Plans() {
  return (
    <DashboardLayout storeName={store.name} requires="wallet:read">
      <PlansContent />
    </DashboardLayout>
  );
}
