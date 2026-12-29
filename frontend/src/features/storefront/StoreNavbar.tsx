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

const layouts: Record<ThemeConfig["navbar"]["style"], { bar: string; brand: string; links: string }> = {
  classic: { bar: "flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-4 py-3", brand: "", links: "" },
  centered: { bar: "flex flex-col items-center gap-3 border-b border-line px-4 py-4", brand: "text-2xl", links: "justify-center" },
  pill: { bar: "m-3 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-full border border-line px-6 py-2 shadow-md max-md:rounded-3xl", brand: "", links: "" },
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

  return (
    <header data-store="navbar" className={`${style.bar} ${config.navbar.sticky ? "sticky top-0 z-20" : ""}`}>
      <Link href={href()} className={`flex min-h-11 items-center gap-2 text-xl font-bold ${style.brand}`}>
        {config.logo ? (
          // صورة يرفعها التاجر بمقاس غير معروف مسبقاً
          // eslint-disable-next-line @next/next/no-img-element
          <img src={config.logo} alt={name} className="h-10 w-auto max-w-40 object-contain" />
        ) : name}
      </Link>
      <nav aria-label={t("storefront.menu")} className={`flex flex-wrap items-center gap-x-5 ${style.links}`}>
        <Link href={href()} className="flex min-h-11 items-center">{t("storefront.home")}</Link>
        <Link href={href("/track")} className="flex min-h-11 items-center">{t("tracking.title")}</Link>
        <Link href={href("/account")} className="flex min-h-11 items-center">{t("customer.title")}</Link>
      </nav>
      <div className={`flex flex-wrap items-center justify-end gap-2 ${config.navbar.style === "centered" ? "" : "ms-auto"}`}>
        {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        <LanguageSelect />
        <button type="button" onClick={toggleMode}
          aria-label={t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
          className="flex size-11 items-center justify-center rounded-md border">
          <Icon name={mode === "dark" ? "sun" : "moon"} />
        </button>
        <Link href={href("/cart")} data-store="cart" className="flex min-h-11 items-center gap-2 px-4 font-bold">
          <Icon name="bag" />
          {t("storefront.cartCount", { count: itemCount(lines) })}
        </Link>
      </div>
    </header>
  );
}
