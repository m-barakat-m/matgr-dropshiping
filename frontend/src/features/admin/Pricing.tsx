"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { AdminLayout } from "./AdminLayout";
import { adminApi } from "./api";
import { formatDateTime } from "./format";
import { useAdminAction, useAdminResource } from "./hooks";
import { invalidPricing, pricingFields, textWithin, type PricingDraft } from "./model";
import type { AdminPricing } from "./types";

function toDraft(pricing: AdminPricing): PricingDraft {
  return {
    freeOrdersPerMonth: pricing.freeOrdersPerMonth,
    extraOrderPrice: pricing.extraOrderPrice,
    defaultCreditLimit: pricing.defaultCreditLimit,
    unlimitedPriceUsd: pricing.unlimitedPriceUsd,
    usdEgpRate: pricing.usdEgpRate,
    referralPercent: pricing.referralPercent,
    themeAuthorPercent: pricing.themeAuthorPercent,
  };
}

function PricingForm({ initial, reload }: { initial: AdminPricing; reload: () => void }) {
  const { t, i18n } = useTranslation();
  const { busy, run } = useAdminAction();
  const [draft, setDraft] = useState<PricingDraft>(() => toDraft(initial));
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const invalid = invalidPricing(draft);
  const validReason = textWithin(reason, 2, 500);
  const planInvalid = invalid.includes("unlimitedPriceUsd") || invalid.includes("usdEgpRate");
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: "EGP" });

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalid.length > 0 || !validReason) return;
    void run(() => adminApi.patch("/admin/pricing", { ...draft, reason: reason.trim() }), reload);
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-3">
      {pricingFields.map((field) => (
        <FormField
          key={field}
          required
          dir="ltr"
          inputMode="decimal"
          label={t(`admin.pricingFields.${field}`)}
          value={draft[field]}
          error={submitted && invalid.includes(field) ? t("admin.invalidValue") : undefined}
          onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))}
        />
      ))}
      {!planInvalid && (
        <p className="text-muted">
          {t("admin.planInEgp", { price: money.format(Number(draft.unlimitedPriceUsd) * Number(draft.usdEgpRate)) })}
        </p>
      )}
      <p className="text-sm text-muted">
        {t("admin.pricing.updatedAt")}: {formatDateTime(initial.updatedAt, i18n.language)}
      </p>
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

export function Pricing() {
  const { t } = useTranslation();
  const { data, failure, reload } = useAdminResource<AdminPricing>("/admin/pricing");

  return (
    <AdminLayout title={t("admin.nav.pricing")} description={t("admin.pricing.description")}>
      {failure ? (
        <ErrorState onRetry={reload} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <PricingForm key={data.updatedAt} initial={data} reload={reload} />
      )}
    </AdminLayout>
  );
}
