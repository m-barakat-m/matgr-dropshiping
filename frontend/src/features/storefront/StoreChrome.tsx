"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Theme } from "@/features/themes/model";
import { themeCss, type StoreProfile } from "./profile";
import { StoreFooter } from "./StoreFooter";
import { StoreHeader, type HeaderLayout } from "./StoreHeader";
import { useStoreProfile } from "./useStoreProfile";

const layouts: Record<string, HeaderLayout> = { "theme-2": "centered" };

const ProfileContext = createContext<{ profile: StoreProfile; layout: HeaderLayout; loading: boolean }>({
  profile: {}, layout: "classic", loading: false,
});
export const useStorefront = () => useContext(ProfileContext);

/** الإطار المشترك لكل صفحات المتجر: ألوان القالب والنافبار والفوتر */
export function StoreChrome({ subdomain, themes, children }: { subdomain: string; themes: Theme[]; children: ReactNode }) {
  const { t } = useTranslation();
  const { profile, isDraft, loading } = useStoreProfile(subdomain);
  const theme = themes.find((item) => item.id === profile.themeId) ?? themes[0];
  const layout = layouts[theme?.id ?? ""] ?? "classic";

  return (
    <div className="store-theme flex min-h-dvh flex-col bg-bg text-text" style={profile.font ? { fontFamily: `"${profile.font}"` } : undefined}>
      {theme && <style>{themeCss(theme, profile)}</style>}
      {isDraft && <p role="status" className="border-b border-line bg-surface p-2 text-center text-sm text-warning">{t("storefront.draft")}</p>}
      <StoreHeader subdomain={subdomain} profile={profile} layout={layout} />
      <ProfileContext.Provider value={{ profile, layout, loading }}>
        <div className="flex-1">{children}</div>
      </ProfileContext.Provider>
      <StoreFooter subdomain={subdomain} profile={profile} />
    </div>
  );
}
