"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { AdminLayout } from "./AdminLayout";
import { invalidPricing, pricingFields, type PricingDraft } from "./model";
import { pricing } from "./sample";

export function Pricing() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [draft, setDraft] = useState<PricingDraft>(pricing);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const invalid = invalidPricing(draft);
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: "EGP" });
  const planInvalid = invalid.includes("unlimitedPriceUsd") || invalid.includes("usdEgpRate");

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalid.length > 0 || !reason.trim()) return;
    toast(t("admin.notSaved"), "danger");
  }

  return (
    <AdminLayout title="pricing">
      <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-3">
        {pricingFields.map((field) => (
          <FormField key={field} required dir="ltr" inputMode="decimal" label={t(`admin.pricingFields.${field}`)}
            value={draft[field]}
            error={submitted && invalid.includes(field) ? t("admin.invalidValue") : undefined}
            onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))} />
        ))}
        {!planInvalid && (
          <p className="text-muted">
            {t("admin.planInEgp", { price: money.format(Number(draft.unlimitedPriceUsd) * Number(draft.usdEgpRate)) })}
          </p>
        )}
        <FormField required label={t("admin.reason")} value={reason}
          error={submitted && !reason.trim() ? t("auth.errors.required") : undefined}
          onChange={(event) => setReason(event.target.value)} />
        <Button type="submit">{t("common.save")}</Button>
      </form>
    </AdminLayout>
  );
}
