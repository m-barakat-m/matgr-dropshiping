"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { useToast } from "@/widgets/Toast";
import { checkSubdomain } from "./subdomain";

export function StoreForm({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const subdomainError = checkSubdomain(subdomain);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    // الإنشاء وفحص التوفر يأتيان مع المرحلة 2
    if (name.trim() && !subdomainError) toast(t("stores.notConnected"), "danger");
  }

  return (
    <DashboardLayout storeName={store.name}>
      <form noValidate onSubmit={submit} className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("stores.create") }]} />
        <h1 className="text-2xl font-bold">{t("stores.create")}</h1>
        <FormField
          required
          label={t("stores.name")}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={submitted && !name.trim() ? t("auth.errors.required") : undefined}
        />
        <FormField
          required
          dir="ltr"
          autoCapitalize="none"
          label={t("stores.subdomain")}
          value={subdomain}
          onChange={(event) => setSubdomain(event.target.value.toLowerCase())}
          error={submitted && subdomainError ? t(`stores.subdomainErrors.${subdomainError}`) : undefined}
        />
        <FormField as="select" label={t("stores.defaultLanguage")} options={languages.map((l) => ({ value: l.code, label: l.name }))} />
        <FormField as="select" label={t("showcase.currency")} options={[
          { value: "EGP", label: t("showcase.currencyEgp") },
          { value: "USD", label: t("showcase.currencyUsd") },
        ]} />
        <Button type="submit">{t("stores.create")}</Button>
      </form>
    </DashboardLayout>
  );
}
