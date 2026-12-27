"use client";

import { useTranslation } from "react-i18next";
import { useResource } from "@/lib/useResource";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { findProduct } from "./api";
import type { StoreProduct } from "./model";
import { ProductView } from "./ProductView";
import { StorefrontShell } from "./StorefrontShell";

const load = (key: string) => {
  const [subdomain = "", slug = ""] = key.split("|");
  return findProduct(subdomain, slug);
};

export function ProductLoader({ subdomain, slug }: { subdomain: string; slug: string }) {
  const { t } = useTranslation();
  const { data, failure, reload } = useResource<StoreProduct | null>(`${subdomain}|${slug}`, load, null);
  if (data) return <ProductView key={data.id} subdomain={subdomain} product={data} />;
  return (
    <StorefrontShell subdomain={subdomain}>
      {failure ? <ErrorState onRetry={reload} /> : data === null ? <p role="status">{t("errors.NOT_FOUND")}</p> : <LoadingState />}
    </StorefrontShell>
  );
}
