"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorKey } from "@/features/auth/errors";
import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId, useStoreSubdomain } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { storePath } from "@/features/storefront/StorefrontShell";
import { publishDraft, saveDraft } from "@/features/theme-config/api";
import "@/features/theme-config/font-faces";
import type { Mode, ThemeConfig } from "@/features/theme-config/model";
import { defaultThemeId, preset } from "@/features/theme-config/presets";
import { saveConfig, useStoredConfig } from "@/features/theme-config/storage";
import { useServerTheme } from "@/features/theme-config/useServerTheme";
import { ApiError } from "@/lib/api";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { Tabs } from "@/widgets/Tabs";
import { useToast } from "@/widgets/Toast";
import { CardsPanel, ColorsPanel, ContentPanel, FontsPanel, LayoutPanel } from "./panels";
import { PreviewFrame } from "./PreviewFrame";

const SAVE_DELAY = 800;

/** رسالة فشل الحفظ، وتذكر الحقل الذي رفضه الخادم */
function useSaveProblem() {
  const { t } = useTranslation();
  return useCallback((error: unknown) => {
    const field = error instanceof ApiError ? error.details[0]?.field : undefined;
    return field ? t("themeStudio.invalidField", { field }) : t(errorKey(error));
  }, [t]);
}

function CustomizerContent() {
  const { t } = useTranslation();
  const storeId = useStoreId();
  const problemText = useSaveProblem();
  const toast = useToast();
  const subdomain = useStoreSubdomain();
  const published = useStoredConfig(subdomain, "published");
  const draft = useStoredConfig(subdomain, "draft");
  const live = published ?? preset(defaultThemeId);
  const config = draft ?? live;
  const changed = JSON.stringify(config) !== JSON.stringify(live);
  const [mode, setMode] = useState<Mode>("light");
  const [resetting, setResetting] = useState(false);
  const source = useServerTheme(storeId, subdomain);
  const connected = source.status === "server";
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const sent = useRef<string>(undefined);
  const serialized = draft ? JSON.stringify(draft) : "";

  // حفظ المسودة على الخادم بعد توقف التعديل
  useEffect(() => {
    if (!storeId || source.status !== "server" || !serialized) return;
    if (serialized === (sent.current ?? source.draft)) return;
    const timer = setTimeout(() => {
      sent.current = serialized;
      saveDraft(storeId, JSON.parse(serialized) as ThemeConfig)
        .then(() => setProblem(undefined))
        .catch((error: unknown) => setProblem(problemText(error)));
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [storeId, source, serialized, problemText]);

  function save(slot: "draft" | "published", next: ThemeConfig) {
    const saved = saveConfig(subdomain, slot, next);
    if (!saved) toast(t("themeStudio.saveFailed"), "danger");
    return saved;
  }
  const update = (change: Partial<ThemeConfig>) => void save("draft", { ...config, ...change });

  async function publish() {
    if (!connected || !storeId) {
      if (save("published", config)) toast(t("themeStudio.published"), "success");
      return;
    }
    setBusy(true);
    try {
      sent.current = JSON.stringify(config);
      await saveDraft(storeId, config);
      await publishDraft(storeId);
      setProblem(undefined);
      save("published", config);
      toast(t("themeStudio.published"), "success");
    } catch (error) {
      toast(problemText(error), "danger");
    } finally {
      setBusy(false);
    }
  }

  if (source.status === "loading") return <LoadingState />;
  if (source.status === "error") return <ErrorState onRetry={() => window.location.reload()} />;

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
          <Button disabled={!changed || busy} onClick={() => void publish()}>{t("themeStudio.publish")}</Button>
        </div>
      </div>
      {!connected && <p role="note" className="rounded-lg border border-line bg-surface p-3 text-sm">{t("themeStudio.localOnly")}</p>}
      {problem && <p role="alert" className="rounded-lg border border-danger p-3 text-sm text-danger">{t("themeStudio.notSavedDraft")} {problem}</p>}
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
