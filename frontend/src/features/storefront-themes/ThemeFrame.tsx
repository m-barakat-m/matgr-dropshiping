"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cssVars, type Tokens } from "@/features/themes/model";
import { itemCount } from "@/features/storefront/cart";
import { storePath } from "@/features/storefront/StorefrontShell";
import { useCart } from "@/features/storefront/useCart";

export interface Layout {
  nav: "centered" | "sidebar" | "pill";
  hero: "editorial" | "bento" | "split";
  card: "portrait" | "dense" | "soft";
}

export interface ThemedProps {
  subdomain: string;
  tokens: Tokens;
  layout: Layout;
  /** أساس روابط الصفحة الرئيسية والمنتج (يختلف في المعاينة) */
  base: string;
  productBase: string;
}

const shell: Record<Layout["nav"], string> = {
  centered: "flex flex-col",
  sidebar: "flex flex-col lg:flex-row",
  pill: "flex flex-col",
};
const nav: Record<Layout["nav"], string> = {
  centered: "flex flex-col items-center gap-3 border-b border-line py-6",
  sidebar: "flex flex-wrap gap-4 bg-surface p-4 lg:w-56 lg:flex-col",
  pill: "sticky top-2 z-10 m-3 flex flex-wrap items-center justify-between gap-3 rounded-full border border-line bg-surface px-6 py-3 shadow-md",
};
const footer: Record<Layout["nav"], string> = {
  centered: "flex flex-col items-center gap-4 border-t border-line py-12 uppercase tracking-widest",
  sidebar: "grid gap-3 border-t-4 border-primary bg-surface p-6 sm:grid-cols-4 lg:hidden",
  pill: "m-3 flex flex-wrap items-center justify-center gap-6 rounded-lg bg-primary p-8 text-on-primary",
};

export function ThemeFrame({ subdomain, tokens, layout, base, children }: Omit<ThemedProps, "productBase"> & { children: ReactNode }) {
  const { t } = useTranslation();
  const { lines } = useCart(subdomain);
  const store = storePath(subdomain);
  const links = (
    <>
      <Link href={`${store}/cart`}>{t("storefront.cartCount", { count: itemCount(lines) })}</Link>
      <Link href={`${store}/track`}>{t("tracking.title")}</Link>
      <Link href={`${store}/account`}>{t("customer.title")}</Link>
    </>
  );
  return (
    <div style={cssVars(tokens) as CSSProperties} className={`min-h-screen bg-bg text-text ${shell[layout.nav]}`}>
      <nav aria-label={t("storefront.menu")} className={nav[layout.nav]}>
        <Link href={base} className="text-2xl font-bold uppercase tracking-widest">{subdomain}</Link>
        <div className={`flex flex-wrap gap-4 ${layout.nav === "sidebar" ? "lg:flex-col" : ""}`}>{links}</div>
      </nav>
      <main className="flex min-w-0 flex-1 flex-col gap-8 p-4">{children}</main>
      <footer className={footer[layout.nav]}>
        <Link href={base} className="font-bold">{subdomain}</Link>
        {links}
      </footer>
    </div>
  );
}
