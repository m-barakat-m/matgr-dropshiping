"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { defaultCardElements, type ProductCards } from "@/features/theme-config/model";
import { Badge } from "@/widgets/Badge";
import { localized, priceSummary, totalStock, type StoreProduct } from "./model";
import { useStoreMoney } from "./StorefrontShell";

const frames: Record<ProductCards["style"], string> = {
  bordered: "border border-line p-3",
  elevated: "p-3 shadow-md",
  minimal: "",
};
const ratios: Record<ProductCards["ratio"], string> = {
  square: "aspect-square",
  portrait: "aspect-[3/4]",
  landscape: "aspect-[4/3]",
};

export function ProductCard({ product, href, cards }: { product: StoreProduct; href: string; cards: ProductCards }) {
  const { t, i18n } = useTranslation();
  const money = useStoreMoney(product.currency);
  const name = localized(product.name, i18n.language);
  const description = localized(product.description, i18n.language);
  const { min, varies } = priceSummary(product);
  const image = product.images?.[0];
  const elements = cards.elements ?? defaultCardElements;

  return (
    <Link href={href} data-store="product-card" className={`flex h-full flex-col gap-2 overflow-hidden ${frames[cards.style]}`}>
      <div className="relative overflow-hidden">
        {image ? (
          // روابط التخزين الخارجي بلا مقاسات معروفة
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" loading="lazy" className={`w-full object-cover ${ratios[cards.ratio]}`} />
        ) : (
          <span aria-hidden className={`flex w-full items-center justify-center bg-bg text-4xl text-muted ${ratios[cards.ratio]}`}>
            {name.charAt(0)}
          </span>
        )}
        {elements.showBadge && totalStock(product) === 0 && (
          <span className="absolute start-2 top-2"><Badge tone="danger">{t("storefront.outOfStock")}</Badge></span>
        )}
      </div>
      <h3 data-store="product-text" className="font-bold">{name}</h3>
      {elements.showDescription && description && (
        <p data-store="description" className="line-clamp-2 text-xs text-muted">{description}</p>
      )}
      {elements.showRating && (
        <p aria-label="rating" className="text-xs text-muted">★★★★★</p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        {elements.showPrice && (
          <p data-store="product-text" className="font-semibold text-primary">
            {varies ? t("storefront.from", { price: money(min) }) : money(min)}
          </p>
        )}
        {elements.showAddToCart && (
          <span data-store="button" className="rounded-full border border-line px-3 py-1 text-xs font-bold">
            {t("storefront.shopNow")}
          </span>
        )}
      </div>
    </Link>
  );
}
