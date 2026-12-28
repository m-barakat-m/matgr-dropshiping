"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreSubdomain } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { storePath } from "@/features/storefront/StorefrontShell";
import "@/features/theme-config/font-faces";
import type { Mode, ThemeConfig } from "@/features/theme-config/model";
import { defaultThemeId, preset } from "@/features/theme-config/presets";
import { saveConfig, useStoredConfig } from "@/features/theme-config/storage";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { Tabs } from "@/widgets/Tabs";
import { useToast } from "@/widgets/Toast";
import { CardsPanel, ColorsPanel, ContentPanel, FontsPanel, LayoutPanel } from "./panels";
import { PreviewFrame } from "./PreviewFrame";

function CustomizerContent() {
  const { t } = useTranslation();
  const toast = useToast();
  const subdomain = useStoreSubdomain();
  const published = useStoredConfig(subdomain, "published");
  const draft = useStoredConfig(subdomain, "draft");
  const live = published ?? preset(defaultThemeId);
  const config = draft ?? live;
  const changed = JSON.stringify(config) !== JSON.stringify(live);
  const [mode, setMode] = useState<Mode>("light");
  const [resetting, setResetting] = useState(false);

  function save(slot: "draft" | "published", next: ThemeConfig) {
    const saved = saveConfig(subdomain, slot, next);
    if (!saved) toast(t("themeStudio.saveFailed"), "danger");
    return saved;
  }
  const update = (change: Partial<ThemeConfig>) => void save("draft", { ...config, ...change });

  function publish() {
    if (save("published", config)) toast(t("themeStudio.published"), "success");
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.themes"), href: "/dashboard/themes" }, { label: t("themeStudio.customize") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">
          {t("themeStudio.customizeTitle", { name: t(`themeStudio.themes.${config.themeId}.name`) })}
        </h1>
        {changed && <Badge tone="warning">{t("themeStudio.unpublished")}</Badge>}
        <div className="ms-auto flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setResetting(true)}>{t("themeStudio.reset")}</Button>
          <Button variant="secondary" disabled={!changed} onClick={() => void save("draft", live)}>{t("themeStudio.discard")}</Button>
          <Button disabled={!changed} onClick={publish}>{t("themeStudio.publish")}</Button>
        </div>
      </div>
      <p role="note" className="rounded-lg border border-line bg-surface p-3 text-sm">{t("themeStudio.localOnly")}</p>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(20rem,24rem)_1fr]">
        <Tabs label={t("themeStudio.customize")} items={[
          { key: "colors", title: t("themeStudio.tabs.colors"), content: <ColorsPanel config={config} update={update} mode={mode} onMode={setMode} /> },
          { key: "layout", title: t("themeStudio.tabs.layout"), content: <LayoutPanel config={config} update={update} /> },
          { key: "cards", title: t("themeStudio.tabs.cards"), content: <CardsPanel config={config} update={update} /> },
          { key: "fonts", title: t("themeStudio.tabs.fonts"), content: <FontsPanel config={config} update={update} /> },
          { key: "content", title: t("themeStudio.tabs.content"), content: <ContentPanel config={config} update={update} /> },
        ]} />
        <div className="xl:sticky xl:top-20 xl:self-start">
          <PreviewFrame path={storePath(subdomain)} />
        </div>
      </div>
      <ConfirmDialog open={resetting} title={t("themeStudio.reset")} message={t("themeStudio.resetMessage")}
        onConfirm={() => { void save("draft", preset(config.themeId)); setResetting(false); }}
        onClose={() => setResetting(false)} />
    </div>
  );
}

export function Customizer() {
  return (
    <DashboardLayout storeName={store.name} requires="themes:customize">
      <CustomizerContent />
    </DashboardLayout>
  );
}
