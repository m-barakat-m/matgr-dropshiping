"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { API_URL } from "@/lib/api";
import { itemCount } from "./cart";
import { sampleCurrency } from "./sample";
import { useCart } from "./useCart";

export const storePath = (subdomain: string) => `/store/${encodeURIComponent(subdomain)}`;

export function useStoreMoney(currency: string = sampleCurrency) {
  const { i18n } = useTranslation();
  const format = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency });
  return (amount: number) => format.format(amount);
}

export function StorefrontShell({ subdomain, children }: { subdomain: string; children: ReactNode }) {
  const { t } = useTranslation();
  const base = storePath(subdomain);
  const { lines } = useCart(subdomain);
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 pb-28">
      <nav aria-label={t("storefront.menu")} className="flex flex-wrap items-center gap-4">
        <Link href={base} className="underline">{t("storefront.products")}</Link>
        <Link href={`${base}/cart`} className="underline">{t("storefront.cartCount", { count: itemCount(lines) })}</Link>
        <Link href={`${base}/track`} className="underline">{t("tracking.title")}</Link>
        <Link href={`${base}/account`} className="underline">{t("customer.title")}</Link>
        {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </nav>
      {children}
    </main>
  );
}
