"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { localized, priceSummary, totalStock } from "./model";
import { StorefrontShell, storePath, useStoreMoney } from "./StorefrontShell";
import { useStoreProducts } from "./useStoreProducts";

export function ProductGrid({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const { data, failure, reload } = useStoreProducts(subdomain);
  const money = useStoreMoney(data?.[0]?.currency);
  return (
    <StorefrontShell subdomain={subdomain}>
      <h1 className="text-2xl font-bold">{t("storefront.products")}</h1>
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : null}
      {data && data.length === 0 && <p className="text-muted">{t("storefront.noProducts")}</p>}
      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {(data ?? []).map((product) => {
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
