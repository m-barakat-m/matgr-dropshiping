import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { can } from "@/features/session/permissions";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getStore, updateStore, type StoreInfo } from "./api";
import { sampleStore } from "./sample";

interface FormProps {
  store: StoreInfo;
  languages: Language[];
  reload: () => void;
}

function Form({ store, languages, reload }: FormProps) {
  const { t } = useTranslation();
  const storeId = useStoreId();
  const editable = can(usePermissions(), "settings:update");
  const { busy, run } = useAction(storeId, reload);
  const [name, setName] = useState(store.name);
  const [defaultLocale, setDefaultLocale] = useState(store.defaultLocale);
  const [currency, setCurrency] = useState(store.currency);
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (name.trim()) void run((id) => updateStore(id, { name: name.trim(), defaultLocale, currency }));
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FormField required disabled={!editable} label={t("stores.name")} value={name}
        onChange={(event) => setName(event.target.value)}
        error={submitted && !name.trim() ? t("auth.errors.required") : undefined} />
      <FormField readOnly dir="ltr" label={t("stores.subdomain")} value={store.subdomain} />
      <FormField as="select" disabled={!editable} label={t("stores.defaultLanguage")} value={defaultLocale}
        onChange={(event) => setDefaultLocale(event.target.value)}
        options={languages.map((l) => ({ value: l.code, label: l.name }))} />
      <FormField as="select" disabled={!editable} label={t("showcase.currency")} value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        options={[
          { value: "EGP", label: t("showcase.currencyEgp") },
          { value: "USD", label: t("showcase.currencyUsd") },
        ]} />
      {editable && <Button type="submit" disabled={busy}>{t("common.save")}</Button>}
    </form>
  );
}

export function StoreSettings({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  const { data, failure, reload } = useResource(useStoreId(), getStore, sampleStore);

  return (
    <section aria-labelledby="store-settings" className="flex flex-col gap-4 rounded-lg border border-line p-4">
      <h2 id="store-settings" className="text-xl font-bold">{t("settings.store")}</h2>
      {failure ? <ErrorState onRetry={reload} /> : data ? <Form store={data} languages={languages} reload={reload} /> : <LoadingState />}
    </section>
  );
}
