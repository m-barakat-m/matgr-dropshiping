"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { useToast } from "@/widgets/Toast";
import { cssVars, fonts, isReadable, modes, type Mode, type Theme } from "./model";

function ThemesContent({ themes }: { themes: Theme[] }) {
  const { t } = useTranslation();
  const toast = useToast();
  const editable = can(usePermissions(), "themes:customize");
  const [themeId, setThemeId] = useState(themes[0]?.id ?? "");
  const [mode, setMode] = useState<Mode>("light");
  const [primary, setPrimary] = useState<Partial<Record<Mode, string>>>({});
  const [font, setFont] = useState<string>(fonts[0]);
  const theme = themes.find((item) => item.id === themeId);
  if (!theme) return null;
  const tokens = { ...theme.tokens[mode], primary: primary[mode] ?? theme.tokens[mode].primary };

  function submit(event: FormEvent) {
    event.preventDefault();
    // الحفظ بلا عقد بعد
    toast(t("themes.notSaved"), "danger");
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.themes") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.themes")}</h1>
        <Badge tone="warning">{t("dashboard.sample")}</Badge>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <FormField as="select" label={t("themes.theme")} value={themeId}
          options={themes.map((item) => ({ value: item.id, label: t(`themes.names.${item.id}`, item.id) }))}
          onChange={(event) => { setThemeId(event.target.value); setPrimary({}); }} />
        <FormField as="select" label={t("themes.mode")} value={mode}
          options={modes.map((value) => ({ value, label: t(`themes.modes.${value}`) }))}
          onChange={(event) => setMode(event.target.value as Mode)} />
        <FormField type="color" disabled={!editable} label={t("themes.primary")} value={tokens.primary}
          onChange={(event) => setPrimary((current) => ({ ...current, [mode]: event.target.value }))} />
        <FormField as="select" disabled={!editable} label={t("themes.font")} value={font}
          options={fonts.map((value) => ({ value, label: value }))} onChange={(event) => setFont(event.target.value)} />
        {!isReadable(tokens) && <p role="alert" className="text-danger">{t("themes.lowContrast")}</p>}

        <section aria-label={t("themes.preview")} style={{ ...cssVars(tokens), fontFamily: `"${font}"` } as CSSProperties}
          className="flex flex-col gap-3 rounded-lg border border-line bg-bg p-4 text-text">
          <p className="text-xl font-bold">{t("themes.sampleProduct")}</p>
          <p className="text-muted">{t("themes.sampleText")}</p>
          <p className="rounded-md bg-surface p-3 text-primary underline">{t("storefront.products")}</p>
          <p className="rounded-md bg-primary p-3 text-center text-on-primary">{t("storefront.addToCart")}</p>
        </section>

        {editable && <Button type="submit">{t("common.save")}</Button>}
      </form>
    </div>
  );
}

export function Themes({ themes }: { themes: Theme[] }) {
  return (
    <DashboardLayout storeName={store.name} requires="themes:read">
      <ThemesContent themes={themes} />
    </DashboardLayout>
  );
}
