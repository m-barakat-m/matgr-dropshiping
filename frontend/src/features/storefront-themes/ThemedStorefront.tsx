"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { localized, priceSummary, totalStock } from "@/features/storefront/model";
import { useStoreMoney } from "@/features/storefront/StorefrontShell";
import { useHomeProducts } from "@/features/storefront/useStoreProducts";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { ThemeFrame, type Layout, type ThemedProps } from "./ThemeFrame";

const grid: Record<Layout["card"], string> = {
  portrait: "grid gap-8 sm:grid-cols-2",
  dense: "grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4",
  soft: "grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
};
const card: Record<Layout["card"], { box: string; media: string }> = {
  portrait: { box: "flex flex-col gap-3 text-center", media: "aspect-[3/4] bg-surface" },
  dense: { box: "flex flex-col gap-1 rounded-sm border border-line p-2 text-sm", media: "aspect-square bg-surface" },
  soft: { box: "flex flex-col items-center gap-3 rounded-lg bg-surface p-4 shadow-md", media: "aspect-square w-3/4 rounded-full bg-bg" },
};

export function ThemedStorefront({ productBase, ...frame }: ThemedProps) {
  const { t, i18n } = useTranslation();
  const { layout } = frame;
  const home = useHomeProducts(frame.subdomain);
  const homeData = home.data;
  const data = homeData
    ? [...homeData.latest, ...homeData.top.filter((product) => !homeData.latest.some((item) => item.slug === product.slug))]
    : undefined;
  const { failure, reload } = home;
  const money = useStoreMoney(data?.[0]?.currency);
  const products = data ?? [];
  const lead = products[0];
  const name = (product: (typeof products)[number]) => localized(product.name, i18n.language);
  const href = (slug: string) => `${productBase}/${slug}`;

  return (
    <ThemeFrame {...frame}>
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : null}
      {data && !lead && <p className="text-muted">{t("storefront.noProducts")}</p>}

      {lead && layout.hero === "editorial" && (
        <header className="flex min-h-96 flex-col items-center justify-end gap-4 bg-surface p-12 text-center">
          <h1 className="text-3xl font-bold sm:text-6xl">{name(lead)}</h1>
          <p className="max-w-xl text-muted">{localized(lead.description, i18n.language)}</p>
          <Link href={href(lead.slug)} className="border-b-2 border-primary pb-1 uppercase tracking-widest">
            {t("storefront.products")}
          </Link>
        </header>
      )}
      {lead && layout.hero === "bento" && (
        <header className="grid gap-2 md:grid-cols-3">
          {products.slice(0, 3).map((product, index) => (
            <Link key={product.slug} href={href(product.slug)}
              className={`flex min-h-32 flex-col justify-end rounded-md p-4 ${index === 0 ? "bg-primary text-on-primary md:col-span-2 md:row-span-2 md:min-h-72" : "bg-surface"}`}>
              <span className="text-xl font-bold">{name(product)}</span>
              <span>{money(priceSummary(product).min)}</span>
            </Link>
          ))}
        </header>
      )}
      {lead && layout.hero === "split" && (
        <header className="grid items-center gap-6 md:grid-cols-2">
          <div className="flex flex-col items-start gap-4">
            <h1 className="text-3xl font-bold sm:text-5xl">{name(lead)}</h1>
            <p className="text-muted">{localized(lead.description, i18n.language)}</p>
            <p className="text-muted">{money(priceSummary(lead).min)}</p>
            <Link href={href(lead.slug)} className="rounded-full bg-primary px-8 py-3 text-on-primary">
              {t("storefront.products")}
            </Link>
          </div>
          <div aria-hidden className="aspect-square rounded-full border border-line bg-surface" />
        </header>
      )}

      <ul className={grid[layout.card]}>
        {products.map((product) => {
          const { min, varies } = priceSummary(product);
          return (
            <li key={product.slug}>
              <Link href={href(product.slug)} className={card[layout.card].box}>
                <div aria-hidden className={card[layout.card].media} />
                <h2 className="font-bold">{name(product)}</h2>
                <p className="text-primary">{varies ? t("storefront.from", { price: money(min) }) : money(min)}</p>
                {totalStock(product) === 0 && <p className="text-danger">{t("storefront.outOfStock")}</p>}
              </Link>
            </li>
          );
        })}
      </ul>
    </ThemeFrame>
  );
}
