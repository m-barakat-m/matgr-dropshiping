"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { API_URL } from "@/lib/api";
import { Badge } from "@/widgets/Badge";
import { sampleCurrency } from "./sample";

export const storePath = (subdomain: string) => `/store/${encodeURIComponent(subdomain)}`;

export function useStoreMoney(currency: string = sampleCurrency) {
  const { i18n } = useTranslation();
  const format = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency });
  return (amount: number) => format.format(amount);
}

/** محتوى الصفحة، والنافبار والفوتر في StoreChrome */
export function StorefrontShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 pb-28">
      {!API_URL && <span><Badge tone="warning">{t("dashboard.sample")}</Badge></span>}
      {children}
    </main>
  );
}
