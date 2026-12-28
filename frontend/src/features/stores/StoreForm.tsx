"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { API_URL, ApiError } from "@/lib/api";
import { Avatar } from "@/widgets/Avatar";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { useToast } from "@/widgets/Toast";
import { createStore, isSubdomainAvailable } from "./api";
import { checkSubdomain } from "./subdomain";

export function StoreForm({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [defaultLocale, setDefaultLocale] = useState(languages[0]?.code ?? "");
  const [currency, setCurrency] = useState("EGP");
  const [takenSubdomain, setTakenSubdomain] = useState<string>();
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const formatError = checkSubdomain(subdomain);
  // الحجز يظهر فور معرفته، وأخطاء الصيغة بعد محاولة الإرسال
  const subdomainError = takenSubdomain === subdomain ? "taken" : submitted ? formatError : undefined;

  async function checkAvailability() {
    if (!API_URL || formatError) return;
    try {
      if (!(await isSubdomainAvailable(subdomain))) setTakenSubdomain(subdomain);
    } catch {
      // فحص مسبق فقط، والإنشاء يعيد الخطأ إن وجد
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!name.trim() || formatError || takenSubdomain === subdomain) return;
    if (!API_URL) return toast(t("common.notConnected"), "danger");
    setBusy(true);
    try {
      await createStore({ name: name.trim(), subdomain, defaultLocale, currency });
      toast(t("common.saved"), "success");
      router.push("/dashboard");
    } catch (error) {
      if (error instanceof ApiError && error.code === "SUBDOMAIN_TAKEN") setTakenSubdomain(subdomain);
      else toast(t(errorKey(error)), "danger");
      setBusy(false);
    }
  }

  return (
    <DashboardLayout storeName={store.name}>
      <form noValidate onSubmit={submit} className="mx-auto flex max-w-2xl flex-col gap-5 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("stores.create") }]} />
        <h1 className="text-2xl font-bold">{t("stores.create")}</h1>
        <div className="flex items-center gap-4 rounded-lg border border-line bg-surface p-4">
          <Avatar name={name.trim() || t("stores.name")} />
          <p className="min-w-0">
            <span className="block truncate text-lg font-bold">{name.trim() || t("stores.namePlaceholder")}</span>
            <span dir="ltr" className="block truncate text-sm text-muted">{subdomain || "your-store"}</span>
          </p>
        </div>
        <fieldset className="flex flex-col gap-4 rounded-lg border border-line p-4">
          <legend className="px-2 font-bold">{t("stores.identity")}</legend>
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
            onBlur={checkAvailability}
            error={subdomainError ? t(`stores.subdomainErrors.${subdomainError}`) : undefined}
          />
        </fieldset>
        <fieldset className="grid gap-4 rounded-lg border border-line p-4 sm:grid-cols-2">
          <legend className="px-2 font-bold">{t("stores.regional")}</legend>
          <FormField
            as="select"
            label={t("stores.defaultLanguage")}
            value={defaultLocale}
            onChange={(event) => setDefaultLocale(event.target.value)}
            options={languages.map((l) => ({ value: l.code, label: l.name }))}
          />
          <FormField
            as="select"
            label={t("showcase.currency")}
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            options={[
              { value: "EGP", label: t("showcase.currencyEgp") },
              { value: "USD", label: t("showcase.currencyUsd") },
            ]}
          />
        </fieldset>
        <Button type="submit" disabled={busy} className="self-stretch sm:self-end">{t("stores.create")}</Button>
      </form>
    </DashboardLayout>
  );
}
