"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { localized, priceSummary, totalStock } from "./model";
import { sampleProducts } from "./sample";
import { StorefrontShell, storePath, useStoreMoney } from "./StorefrontShell";

export function ProductGrid({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const money = useStoreMoney();
  return (
    <StorefrontShell subdomain={subdomain}>
      <h1 className="text-2xl font-bold">{t("storefront.products")}</h1>
      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {sampleProducts.map((product) => {
          const { min, varies } = priceSummary(product);
          return (
            <li key={product.slug}>
              <Link
                href={`${storePath(subdomain)}/products/${product.slug}`}
                className="flex h-full flex-col gap-2 rounded-lg border border-line p-4"
              >
                <h2 className="text-xl font-bold">{localized(product.name, i18n.language)}</h2>
                <p>{varies ? t("storefront.from", { price: money(min) }) : money(min)}</p>
                {totalStock(product) === 0 && <span><Badge tone="danger">{t("storefront.outOfStock")}</Badge></span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </StorefrontShell>
  );
}
