"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { AdminLayout } from "./AdminLayout";
import { adminApi } from "./api";
import { formatMoney } from "./format";
import { useAdminAction, useAdminResource } from "./hooks";
import { isPositiveMoney, textWithin } from "./model";
import type { AdminPlan } from "./types";

function UnlimitedForm({ plan, reload }: { plan: AdminPlan; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [priceUsd, setPriceUsd] = useState(plan.priceUsd);
  const [active, setActive] = useState(plan.isActive);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validPrice = isPositiveMoney(priceUsd);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validPrice || !validReason) return;
    void run(
      () => adminApi.patch("/admin/plans/unlimited", { priceUsd: priceUsd.trim(), isActive: active, reason: reason.trim() }),
      reload,
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField
        required
        dir="ltr"
        inputMode="decimal"
        label={t("admin.pricingFields.unlimitedPriceUsd")}
        value={priceUsd}
        error={submitted && !validPrice ? t("admin.invalidValue") : undefined}
        onChange={(event) => setPriceUsd(event.target.value)}
      />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t("admin.plans.active")}
      </label>
      <FormField
        required
        label={t("admin.reason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("common.save")}</Button>
    </form>
  );
}

export function Plans() {
  const { t, i18n } = useTranslation();
  const { data, failure, loading, reload } = useAdminResource<AdminPlan[]>("/admin/plans");

  return (
    <AdminLayout title={t("admin.nav.plans")} description={t("admin.plans.description")}>
      {failure ? (
        <ErrorState onRetry={reload} />
      ) : loading && !data ? (
        <LoadingState />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {(data ?? []).map((plan) => (
            <section key={plan.key} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
              <header className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold">{t(`plans.names.${plan.key}`, { defaultValue: plan.key })}</h2>
                <Badge tone={plan.isActive ? "success" : "neutral"}>
                  {plan.isActive ? t("admin.plans.active") : t("admin.plans.inactive")}
                </Badge>
              </header>
              <p className="text-muted">{t("admin.plans.price")}</p>
              <p className="text-xl font-bold">
                {formatMoney(plan.priceUsd, i18n.language, "USD")} | {formatMoney(plan.priceEgp, i18n.language)}
              </p>
              <p className="text-sm text-muted">{t(`plans.descriptions.${plan.key}`, { defaultValue: "" })}</p>
              {plan.key === "unlimited" && <UnlimitedForm key={`${plan.priceUsd}-${plan.isActive}`} plan={plan} reload={reload} />}
            </section>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
