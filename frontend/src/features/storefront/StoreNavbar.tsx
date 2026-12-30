"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import type { ThemeConfig } from "@/features/theme-config/model";
import { usePublicName } from "@/features/theme-config/storage";
import { Badge } from "@/widgets/Badge";
import { Icon } from "@/widgets/Icon";
import { LanguageSelect } from "@/widgets/LanguageSelect";
import { usePreferences } from "@/widgets/preferences-context";
import { API_URL } from "@/lib/api";
import { itemCount } from "./cart";
import { useCart } from "./useCart";

const DEFAULT_LOGO = "/stores_logo/logo_test.png";

const layouts: Record<ThemeConfig["navbar"]["style"], { wrap: string; bar: string; brand: string; links: string }> = {
  classic: {
    wrap: "border-b border-line",
    bar: "mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 sm:px-6",
    brand: "text-base sm:text-lg",
    links: "text-sm font-medium",
  },
  centered: {
    wrap: "border-b border-line",
    bar: "mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-2 sm:px-6",
    brand: "text-base sm:text-lg",
    links: "text-sm font-medium md:mx-auto",
  },
  pill: {
    wrap: "px-3 pt-2.5 sm:px-4",
    bar: "mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 rounded-full border border-line px-4 py-1.5 shadow-sm sm:px-5 max-md:rounded-2xl",
    brand: "text-base sm:text-lg",
    links: "text-sm font-medium",
  },
};

interface Props {
  subdomain: string;
  config: ThemeConfig;
  href: (path?: string) => string;
}

export function StoreNavbar({ subdomain, config, href }: Props) {
  const { t } = useTranslation();
  const { mode, toggleMode } = usePreferences();
  const { lines } = useCart(subdomain);
  const name = usePublicName(subdomain);
  const style = layouts[config.navbar.style];
  const logoSrc = config.logo || DEFAULT_LOGO;
  const showStoreName = config.navbar.showStoreName === true;

  return (
    <header className={`${style.wrap} ${config.navbar.sticky ? "sticky top-0 z-20" : ""}`}>
      <div data-store="navbar" className={style.bar}>
        <Link
          href={href()}
          aria-label={name}
          className={`flex min-h-9 shrink-0 items-center gap-2 font-bold no-underline ${style.brand}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} alt={name} className="h-8 w-8 rounded-md object-contain" />
          {showStoreName && <span className="max-w-44 truncate">{name}</span>}
        </Link>
        <nav aria-label={t("storefront.menu")} className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${style.links}`}>
          <Link href={href()} className="flex min-h-9 items-center no-underline transition hover:opacity-75">{t("storefront.home")}</Link>
          <Link href={href("/track")} className="flex min-h-9 items-center no-underline transition hover:opacity-75">{t("tracking.title")}</Link>
          <Link href={href("/account")} className="flex min-h-9 items-center no-underline transition hover:opacity-75">{t("customer.title")}</Link>
        </nav>
        <div className={`flex flex-wrap items-center justify-end gap-1.5 ${config.navbar.style === "centered" ? "" : "ms-auto"}`}>
          {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
          <LanguageSelect />
          <button
            type="button"
            onClick={toggleMode}
            aria-label={t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
            className="flex size-9 items-center justify-center rounded-md border border-line transition hover:opacity-80"
          >
            <Icon name={mode === "dark" ? "sun" : "moon"} />
          </button>
          <Link
            href={href("/cart")}
            data-store="cart"
            className="flex min-h-9 items-center gap-1.5 px-3 text-sm font-bold no-underline transition hover:opacity-90"
          >
            <Icon name="bag" />
            {t("storefront.cartCount", { count: itemCount(lines) })}
          </Link>
        </div>
      </div>
    </header>
  );
}
