"use client";

import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import type { ProductCards, SectionType, ThemeConfig } from "@/features/theme-config/model";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { localized, type StoreProduct } from "./model";
import { ProductCard } from "./ProductCard";
import { StorefrontShell, storePath } from "./StorefrontShell";
import { useStoreProducts } from "./useStoreProducts";
import { useStoreTheme } from "./useStoreTheme";

const grids: Record<ProductCards["columns"], string> = {
  2: "grid grid-cols-2 gap-3 sm:gap-6",
  3: "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3",
  4: "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4",
};

function Hero({ config, products }: { config: ThemeConfig; products: StoreProduct[] }) {
  const { t, i18n } = useTranslation();
  const title = localized(config.hero.title, i18n.language) || t("storefront.heroTitle");
  const text = localized(config.hero.text, i18n.language) || t("storefront.heroText");
  const image = products.find((product) => product.images?.length)?.images?.[0];
  const content = (
    <>
      <h1 className="font-bold">{title}</h1>
      <p data-store="description" className="max-w-xl text-muted">{text}</p>
      <a href="#products" data-store="button" className="inline-flex min-h-11 items-center border px-6 font-bold">
        {t("storefront.shopNow")}
      </a>
    </>
  );

  if (config.hero.style === "split") {
    return (
      <header data-store="card" className="grid items-center gap-6 p-6 md:grid-cols-2 md:p-10">
        <div className="flex flex-col items-start gap-4">{content}</div>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="aspect-[4/3] w-full rounded-[var(--store-radius)] object-cover" />
        ) : <div aria-hidden className="aspect-[4/3] w-full rounded-[var(--store-radius)] bg-primary opacity-15" />}
      </header>
    );
  }
  if (config.hero.style === "editorial") {
    return <header className="flex min-h-72 flex-col items-start justify-end gap-4 border-b-2 border-text py-10 sm:min-h-96">{content}</header>;
  }
  return <header data-store="card" className="flex flex-col items-center gap-4 px-6 py-14 text-center">{content}</header>;
}

function Banner({ config }: { config: ThemeConfig }) {
  const { t, i18n } = useTranslation();
  const title = localized(config.banner.title, i18n.language) || t("storefront.bannerTitle");
  const text = localized(config.banner.text, i18n.language) || t("storefront.bannerText");
  return (
    <aside data-store="card" className="overflow-hidden border border-line">
      {config.banner.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={config.banner.image} alt="" className="aspect-[3/1] w-full object-cover max-sm:aspect-[16/9]" />
      )}
      <div className="flex flex-col items-center gap-2 p-6 text-center">
        <h2 className="font-bold">{title}</h2>
        <p data-store="description" className="text-muted">{text}</p>
      </div>
    </aside>
  );
}

function Sections({ subdomain }: { subdomain: string }) {
  const { t } = useTranslation();
  const { config, query } = useStoreTheme(subdomain);
  const { data, failure, reload } = useStoreProducts(subdomain);
  const products = data ?? [];
  // الخادم لا يرتب حسب المبيعات أو التاريخ بعد (REQUIREMENTS.md)
  const lists: Record<"topProducts" | "latestProducts", StoreProduct[]> = {
    topProducts: products,
    latestProducts: [...products].reverse(),
  };

  const list = (type: "topProducts" | "latestProducts") => {
    const cards = config[type];
    return (
      <section key={type} aria-label={t(`storefront.${type}`)} className="flex flex-col gap-4">
        <h2 className="font-bold">{t(`storefront.${type}`)}</h2>
        <ul className={grids[cards.columns]}>
          {lists[type].slice(0, cards.count).map((product) => (
            <li key={product.slug}>
              <ProductCard product={product} cards={cards} href={`${storePath(subdomain)}/products/${product.slug}${query}`} />
            </li>
          ))}
        </ul>
      </section>
    );
  };

  const render: Record<SectionType, () => React.ReactNode> = {
    hero: () => <Hero key="hero" config={config} products={products} />,
    banner: () => <Banner key="banner" config={config} />,
    topProducts: () => list("topProducts"),
    latestProducts: () => list("latestProducts"),
  };

  return (
    <div id="products" className="flex flex-col gap-10">
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : data.length === 0 && (
        <p className="text-muted">{t("storefront.noProducts")}</p>
      )}
      {config.sections.filter((section) => section.enabled)
        .filter((section) => products.length > 0 || section.type === "hero" || section.type === "banner")
        .map((section) => render[section.type]())}
    </div>
  );
}

export function HomeView({ subdomain }: { subdomain: string }) {
  return (
    <StorefrontShell subdomain={subdomain}>
      <Suspense>
        <Sections subdomain={subdomain} />
      </Suspense>
    </StorefrontShell>
  );
}
