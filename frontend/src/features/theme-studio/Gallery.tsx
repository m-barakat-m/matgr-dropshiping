"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId, useStoreSubdomain } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { storePath } from "@/features/storefront/StorefrontShell";
import { errorKey } from "@/features/auth/errors";
import { publishDraft, saveDraft } from "@/features/theme-config/api";
import "@/features/theme-config/font-faces";
import { themeVars } from "@/features/theme-config/css-vars";
import { themeIds, type ThemeConfig, type ThemeId } from "@/features/theme-config/model";
import { defaultThemeId, preset } from "@/features/theme-config/presets";
import { saveConfig, useStoredConfig } from "@/features/theme-config/storage";
import { useServerTheme } from "@/features/theme-config/useServerTheme";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { usePreferences } from "@/widgets/preferences-context";

const action = "inline-flex min-h-11 flex-1 items-center justify-center rounded-md border px-4 font-bold";

/** صورة مصغرة مرسومة من إعداد القالب نفسه */
function Thumbnail({ config }: { config: ThemeConfig }) {
  const { mode } = usePreferences();
  const { i18n } = useTranslation();
  return (
    <div aria-hidden style={themeVars(config, mode, i18n.language) as CSSProperties} className="flex h-48 flex-col gap-2 bg-bg p-3 text-text">
      <div className="flex items-center justify-between rounded-[var(--store-radius)] bg-[var(--store-navbarBg)] px-2 py-1 text-[var(--store-navbarText)]">
        <span className="text-sm font-bold" style={{ fontFamily: "var(--store-font)" }}>Aa | أب</span>
        <span className="h-3 w-8 rounded-full bg-[var(--store-cartBg)]" />
      </div>
      <div className={`flex flex-col gap-1 rounded-[var(--store-radius)] bg-surface p-3 ${config.hero.style === "center" ? "items-center" : "items-start"}`}>
        <span className="h-2 w-24 rounded-full bg-text" />
        <span className="h-2 w-32 rounded-full bg-[var(--color-text-muted)]" />
        <span className="h-4 w-14 rounded-[var(--store-radius)] bg-[var(--store-buttonBg)]" />
      </div>
      <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${config.topProducts.columns}, 1fr)` }}>
        {Array.from({ length: config.topProducts.columns }, (_, index) => (
          <span key={index} className="rounded-[var(--store-radius)] border border-line bg-[var(--store-productCardBg)]" />
        ))}
      </div>
    </div>
  );
}

function GalleryContent() {
  const { t } = useTranslation();
  const toast = useToast();
  const subdomain = useStoreSubdomain();
  const editable = can(usePermissions(), "themes:customize");
  const published = useStoredConfig(subdomain, "published");
  const current = published ?? preset(defaultThemeId);
  const [pending, setPending] = useState<ThemeId>();
  const storeId = useStoreId();
  const source = useServerTheme(storeId, subdomain);
  const connected = source.status === "server";

  async function apply(id: ThemeId) {
    setPending(undefined);
    const next = preset(id);
    // هوية المتجر ونصوصه تبقى عند تغيير القالب
    const config: ThemeConfig = {
      ...next, logo: current.logo, footer: current.footer, banner: current.banner,
      hero: { ...next.hero, title: current.hero.title, text: current.hero.text },
    };
    if (connected && storeId) {
      try {
        await saveDraft(storeId, config);
        await publishDraft(storeId);
      } catch (error) {
        return toast(t(errorKey(error)), "danger");
      }
    }
    const saved = saveConfig(subdomain, "published", config) && saveConfig(subdomain, "draft", config);
    toast(t(saved || connected ? "themeStudio.applied" : "themeStudio.saveFailed"), saved || connected ? "success" : "danger");
  }

  if (source.status === "loading") return <LoadingState />;
  if (source.status === "error") return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.themes") }]} />
      <h1 className="text-2xl font-bold">{t("nav.themes")}</h1>
      {!connected && <p role="note" className="rounded-lg border border-line bg-surface p-3 text-sm">{t("themeStudio.localOnly")}</p>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {themeIds.map((id) => {
          const active = current.themeId === id;
          const config = active ? current : preset(id);
          return (
            <li key={id} className={`flex flex-col overflow-hidden rounded-lg border ${active ? "border-primary shadow-md" : "border-line"}`}>
              <Thumbnail config={config} />
              <div className="flex flex-1 flex-col gap-3 border-t border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{t(`themeStudio.themes.${id}.name`)}</h2>
                  {active && <Badge tone="success">{t("themeStudio.active")}</Badge>}
                </div>
                <p className="flex-1 text-sm text-muted">{t(`themeStudio.themes.${id}.description`)}</p>
                <div className="flex flex-wrap gap-2">
                  <a href={`${storePath(subdomain)}?preview=${id}`} target="_blank" rel="noreferrer"
                    aria-label={t("themeStudio.previewItem", { name: t(`themeStudio.themes.${id}.name`) })}
                    className={`${action} border-input`}>
                    {t("themeStudio.preview")}
                  </a>
                  {editable && (active ? (
                    <Link href="/dashboard/themes/customize" className={`${action} border-primary bg-primary text-on-primary`}>
                      {t("themeStudio.customize")}
                    </Link>
                  ) : (
                    <Button className="flex-1" onClick={() => (published ? setPending(id) : void apply(id))}
                      aria-label={t("themeStudio.useItem", { name: t(`themeStudio.themes.${id}.name`) })}>
                      {t("themeStudio.use")}
                    </Button>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog open={pending !== undefined} title={t("themeStudio.switchTitle")} message={t("themeStudio.switchMessage")}
        onConfirm={() => pending && void apply(pending)} onClose={() => setPending(undefined)} />
    </div>
  );
}

export function Gallery() {
  return (
    <DashboardLayout storeName={store.name} requires="themes:read">
      <GalleryContent />
    </DashboardLayout>
  );
}
