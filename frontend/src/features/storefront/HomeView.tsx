"use client";

import { Fragment, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isLink, type BannerItem, type ProductCards, type SectionType, type ThemeConfig } from "@/features/theme-config/model";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { localized, type StoreProduct } from "./model";
import { ProductCard } from "./ProductCard";
import { StorefrontShell, storePath } from "./StorefrontShell";
import { TickerBar } from "./TickerBar";
import { useHomeProducts } from "./useStoreProducts";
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

function SliderSection({ config }: { config: ThemeConfig }) {
  const { i18n } = useTranslation();
  const slider = config.slider;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slides = slider?.slides ?? [];

  useEffect(() => {
    if (!slider?.enabled || !slider.autoplay || paused || slides.length < 2) return;
    if (typeof window !== "undefined" && window.innerWidth < 640) return;
    const timer = window.setInterval(() => setIndex((prev) => (prev + 1) % slides.length), slider.intervalMs);
    return () => window.clearInterval(timer);
  }, [slider?.enabled, slider?.autoplay, slider?.intervalMs, paused, slides.length]);

  if (!slider?.enabled || slides.length === 0) return null;
  const current = slides[index % slides.length]!;
  const title = localized(current.title, i18n.language);

  return (
    <section
      aria-label="slider"
      data-store="card"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-[var(--store-radius)] border border-line"
    >
      {current.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={current.image} alt={title} className="aspect-[21/9] w-full object-cover max-sm:aspect-[16/9]" />
      ) : (
        <div className="flex aspect-[21/9] items-center justify-center bg-surface p-8 text-center">
          <h2 className="text-2xl font-bold">{title}</h2>
        </div>
      )}
      {title && current.image && (
        <div className="flex items-center justify-between gap-4 bg-surface/90 p-4">
          <h2 className="font-bold">{title}</h2>
          {isLink(current.link) && (
            <a href={current.link} rel="noreferrer" target="_blank" data-store="button" className="rounded-full border border-line px-4 py-1 text-sm font-bold">
              {i18n.language === "ar" ? "عرض" : "View"}
            </a>
          )}
        </div>
      )}
      {slides.length > 1 && (
        <div className="absolute bottom-3 end-3 flex gap-1.5">
          {slides.map((_, dot) => (
            <button key={dot} type="button" aria-label={`slide ${dot + 1}`} onClick={() => setIndex(dot)}
              className={`h-2 rounded-full transition-all ${dot === index % slides.length ? "w-6 bg-primary" : "w-2 bg-line"}`} />
          ))}
        </div>
      )}
    </section>
  );
}

function DropSection({ config }: { config: ThemeConfig }) {
  const { i18n } = useTranslation();
  const drop = config.drop;
  if (!drop?.enabled) return null;
  const title = localized(drop.title, i18n.language);
  const text = localized(drop.text, i18n.language);
  const cta = localized(drop.ctaLabel, i18n.language);

  return (
    <section data-store="card" className="flex flex-col items-start gap-3 rounded-[var(--store-radius)] border border-primary/40 bg-surface p-6 sm:p-8">
      {drop.campaignKey && (
        <span data-store="badge" className="rounded-full px-3 py-1 text-xs font-bold">{drop.campaignKey}</span>
      )}
      {title && <h2 className="text-2xl font-bold">{title}</h2>}
      {text && <p data-store="description" className="max-w-2xl text-muted">{text}</p>}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        {isLink(drop.ctaUrl) && cta && (
          <a href={drop.ctaUrl} rel="noreferrer" target="_blank" data-store="button" className="inline-flex min-h-11 items-center rounded-full border px-6 font-bold">
            {cta}
          </a>
        )}
        {drop.endsAt && <span className="text-xs text-muted" dir="ltr">{drop.endsAt}</span>}
      </div>
    </section>
  );
}

const bannerSpan: Record<BannerItem["size"], string> = {
  sm: "md:col-span-4",
  md: "md:col-span-6",
  lg: "md:col-span-8",
  full: "md:col-span-12",
};

function BannersSection({ config }: { config: ThemeConfig }) {
  const { i18n } = useTranslation();
  const items = (config.banners ?? []).filter((item) => item.enabled);
  if (items.length === 0) return null;

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-12" aria-label="banners">
      {items.map((item) => {
        const title = localized(item.title, i18n.language);
        const text = localized(item.text, i18n.language);
        const content = (
          <div data-store="card" className="flex h-full flex-col overflow-hidden rounded-[var(--store-radius)] border border-line">
            {item.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image} alt={title} className="aspect-[16/9] w-full object-cover" />
            )}
            <div className="flex flex-col gap-1 p-4">
              {title && <h3 className="font-bold">{title}</h3>}
              {text && <p data-store="description" className="text-sm text-muted">{text}</p>}
            </div>
          </div>
        );
        return (
          <div key={item.id} className={bannerSpan[item.size]}>
            {isLink(item.link) ? <a href={item.link} rel="noreferrer" target="_blank" className="block h-full">{content}</a> : content}
          </div>
        );
      })}
    </section>
  );
}

function Sections({ subdomain }: { subdomain: string }) {
  const { t } = useTranslation();
  const { config, query } = useStoreTheme(subdomain);
  const { data, failure, reload } = useHomeProducts(subdomain);
  const products = data?.latest ?? [];
  const lists: Record<"topProducts" | "latestProducts", StoreProduct[]> = {
    topProducts: data?.top ?? [],
    latestProducts: products,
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
    hero: () => <Hero config={config} products={products} />,
    banner: () => <Banner config={config} />,
    topProducts: () => list("topProducts"),
    latestProducts: () => list("latestProducts"),
    slider: () => <SliderSection config={config} />,
    drop: () => <DropSection config={config} />,
    banners: () => <BannersSection config={config} />,
  };

  const activeTypes = new Set(config.sections.map((section) => section.type));
  const ordered = [
    ...config.sections,
    ...(config.slider?.enabled && !activeTypes.has("slider") ? [{ type: "slider" as const, enabled: true }] : []),
    ...(config.drop?.enabled && !activeTypes.has("drop") ? [{ type: "drop" as const, enabled: true }] : []),
    ...((config.banners?.some((b) => b.enabled)) && !activeTypes.has("banners") ? [{ type: "banners" as const, enabled: true }] : []),
  ];

  return (
    <div id="products" className="flex flex-col gap-10">
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : products.length === 0 && (
        <p className="text-muted">{t("storefront.noProducts")}</p>
      )}
      {ordered.filter((section) => section.enabled)
        .filter((section) => products.length > 0 || !["topProducts", "latestProducts"].includes(section.type))
        .map((section) => (
          <Fragment key={section.type}>
            {render[section.type]()}
            {config.ticker?.position === "afterSection" && config.ticker.afterSection === section.type && (
              <TickerBar ticker={config.ticker} />
            )}
          </Fragment>
        ))}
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
