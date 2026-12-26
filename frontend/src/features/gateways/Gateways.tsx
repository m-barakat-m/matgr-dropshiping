"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { providers, sampleGateways } from "./sample";

const empty = { provider: providers[0].id as string, apiKey: "", apiSecret: "" };

function GatewaysContent() {
  const { t } = useTranslation();
  const toast = useToast();
  const manageable = can(usePermissions(), "gateways:manage");
  const [draft, setDraft] = useState(empty);
  const [submitted, setSubmitted] = useState(false);
  const required = (value: string) => (submitted && !value.trim() ? t("auth.errors.required") : undefined);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!draft.apiKey.trim() || !draft.apiSecret.trim()) return;
    // الحفظ بلا عقد بعد، ولا تبقى الأسرار في الصفحة
    setDraft({ ...empty, provider: draft.provider });
    setSubmitted(false);
    toast(t("gateways.notSaved"), "danger");
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.gateways") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.gateways")}</h1>
        <Badge tone="warning">{t("dashboard.sample")}</Badge>
      </div>
      <ul className="rounded-lg border border-line">
        {providers.map((provider) => (
          <li key={provider.id} className="flex items-center justify-between gap-3 border-b border-line p-3 last:border-b-0">
            <span dir="ltr">{provider.name}</span>
            <Badge tone={sampleGateways[provider.id] ? "success" : "neutral"}>
              {t(sampleGateways[provider.id] ? "gateways.enabled" : "gateways.disabled")}
            </Badge>
          </li>
        ))}
      </ul>
      {manageable && (
        <form noValidate onSubmit={submit} aria-labelledby="connect-gateway" className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <h2 id="connect-gateway" className="text-xl font-bold">{t("gateways.connect")}</h2>
          <FormField as="select" label={t("gateways.provider")} value={draft.provider}
            options={providers.map((provider) => ({ value: provider.id, label: provider.name }))}
            onChange={(event) => setDraft({ ...draft, provider: event.target.value })} />
          <FormField required type="password" dir="ltr" autoComplete="off" label={t("gateways.apiKey")} value={draft.apiKey}
            error={required(draft.apiKey)} onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })} />
          <FormField required type="password" dir="ltr" autoComplete="off" label={t("gateways.apiSecret")} value={draft.apiSecret}
            error={required(draft.apiSecret)} onChange={(event) => setDraft({ ...draft, apiSecret: event.target.value })} />
          <Button type="submit">{t("common.save")}</Button>
        </form>
      )}
    </div>
  );
}

export function Gateways() {
  return (
    <DashboardLayout storeName={store.name} requires="gateways:read">
      <GatewaysContent />
    </DashboardLayout>
  );
}
