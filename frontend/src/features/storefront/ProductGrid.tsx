"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { ProductImage } from "./ProductImage";
import { useStorefront } from "./StoreChrome";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { localized, priceSummary, totalStock } from "./model";
import { StorefrontShell, storePath, useStoreMoney } from "./StorefrontShell";
import { useStoreProducts } from "./useStoreProducts";

export function ProductGrid({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const { data, failure, reload } = useStoreProducts(subdomain);
  const money = useStoreMoney(data?.[0]?.currency);
  const { profile, layout } = useStorefront();
  return (
    <StorefrontShell>
      <section className={`flex flex-col gap-3 rounded-lg bg-surface px-6 py-12 ${layout === "centered" ? "items-center text-center" : "items-start"}`}>
        <p className="text-3xl font-bold sm:text-4xl">{profile.name ?? subdomain}</p>
        <p className="max-w-xl text-muted">{profile.about ?? t("storefront.heroText")}</p>
        <a href="#products" className="flex min-h-11 items-center rounded-md bg-primary px-6 text-on-primary">{t("storefront.shopNow")}</a>
      </section>
      <h1 id="products" className={`scroll-mt-32 text-2xl font-bold ${layout === "centered" ? "text-center" : ""}`}>{t("storefront.products")}</h1>
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : null}
      {data && data.length === 0 && <p className="text-muted">{t("storefront.noProducts")}</p>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {(data ?? []).map((product) => {
          const { min, varies } = priceSummary(product);
          return (
            <li key={product.slug}>
              <Link
                href={`${storePath(subdomain)}/products/${product.slug}`}
                className={`flex h-full flex-col gap-2 ${layout === "centered" ? "items-center text-center" : ""}`}
              >
                <span className="block w-full"><ProductImage src={product.images?.[0]} name={localized(product.name, i18n.language)} /></span>
                <h2 className="font-bold">{localized(product.name, i18n.language)}</h2>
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
