"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { connectGateway, type GatewayMode, type Provider } from "./api";
import { FIELD_MAX } from "./sample";

interface Props {
  providers: Provider[];
  busy: boolean;
  nameOf: (id: string) => string;
  onConnect: (run: (storeId: string) => Promise<unknown>) => void;
}

/** الحقول تأتي من الخادم لكل مزود */
export function ConnectGateway({ providers, busy, nameOf, onConnect }: Props) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState("");
  const [mode, setMode] = useState<GatewayMode>("test");
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const provider = providers.find((item) => item.id === chosen) ?? providers[0];
  if (!provider) return null;
  const value = (key: string) => (values[key] ?? "").trim();
  const reset = () => {
    setValues({});
    setSubmitted(false);
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!provider || provider.fields.some((field) => field.required && !value(field.key))) return;
    const credentials = Object.fromEntries(
      provider.fields.filter((field) => value(field.key)).map((field) => [field.key, value(field.key)]),
    );
    const body = { provider: provider.id, mode, credentials };
    // لا تبقى الأسرار في الصفحة حتى لو فشل الحفظ
    reset();
    onConnect((storeId) => connectGateway(storeId, body));
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby="connect-gateway" className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h2 id="connect-gateway" className="text-xl font-bold">{t("gateways.connect")}</h2>
      <FormField as="select" label={t("gateways.provider")} value={provider.id}
        options={providers.map((item) => ({ value: item.id, label: nameOf(item.id) }))}
        onChange={(event) => {
          setChosen(event.target.value);
          reset();
        }} />
      <FormField as="select" label={t("gateways.mode")} value={mode}
        options={(["test", "live"] as const).map((item) => ({ value: item, label: t(`gateways.modes.${item}`) }))}
        onChange={(event) => setMode(event.target.value === "live" ? "live" : "test")} />
      {provider.fields.map((field) => (
        <FormField key={`${provider.id}-${field.key}`} label={t(`gateways.fields.${field.key}`, { defaultValue: field.key })}
          required={field.required} type={field.secret ? "password" : "text"} dir="ltr" autoComplete="off" maxLength={FIELD_MAX}
          value={values[field.key] ?? ""}
          error={submitted && field.required && !value(field.key) ? t("gateways.fieldRequired") : undefined}
          onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />
      ))}
      <Button type="submit" disabled={busy}>{t("common.save")}</Button>
    </form>
  );
}
