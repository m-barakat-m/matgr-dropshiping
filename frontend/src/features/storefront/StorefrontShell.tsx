"use client";

import { Suspense, type CSSProperties, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import "@/features/theme-config/font-faces";
import { CONTENT_ID, SkipLink } from "@/widgets/SkipLink";
import "@/features/theme-config/store-theme.css";
import { themeVars } from "@/features/theme-config/css-vars";
import { usePublicTheme } from "@/features/theme-config/useServerTheme";
import { API_URL } from "@/lib/api";
import { LoadingState } from "@/widgets/StateViews";
import { StoreFooter } from "./StoreFooter";
import { StoreNavbar } from "./StoreNavbar";
import { TickerBar } from "./TickerBar";
import { sampleCurrency } from "./sample";
import { useStoreTheme } from "./useStoreTheme";

export const storePath = (subdomain: string) => `/store/${encodeURIComponent(subdomain)}`;

export function useStoreMoney(currency: string = sampleCurrency) {
  const { i18n } = useTranslation();
  const format = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency });
  return (amount: number) => format.format(amount);
}

interface Props {
  subdomain: string;
  children: ReactNode;
}

function Themed({ subdomain, children }: Props) {
  const { t, i18n } = useTranslation();
  const { config, mode, preview, query } = useStoreTheme(subdomain);
  const ready = usePublicTheme(subdomain, Boolean(API_URL) && !preview);
  const href = (path = "") => `${storePath(subdomain)}${path}${query}`;

  if (!ready) return <LoadingState />;

  return (
    <div style={themeVars(config, mode, i18n.language) as CSSProperties} className="store-theme flex min-h-dvh flex-col bg-bg text-text">
      {preview && <p role="status" className="bg-surface px-4 py-1 text-center text-sm">{t("storefront.previewing")}</p>}
      <SkipLink />
      {config.ticker?.position === "aboveNavbar" && <TickerBar ticker={config.ticker} />}
      <StoreNavbar subdomain={subdomain} config={config} href={href} />
      {config.ticker?.position === "belowNavbar" && <TickerBar ticker={config.ticker} />}
      <main id={CONTENT_ID} tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-28">{children}</main>
      <StoreFooter subdomain={subdomain} config={config} href={href} />
    </div>
  );
}

/** إطار كل صفحات المتجر، ويطبق قالب التاجر */
export function StorefrontShell(props: Props) {
  return (
    <Suspense>
      <Themed {...props} />
    </Suspense>
  );
}
