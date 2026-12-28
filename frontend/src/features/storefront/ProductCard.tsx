"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import type { ProductCards } from "@/features/theme-config/model";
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
  const { min, varies } = priceSummary(product);
  const image = product.images?.[0];

  return (
    <Link href={href} data-store="product-card" className={`flex h-full flex-col gap-2 overflow-hidden ${frames[cards.style]}`}>
      {image ? (
        // روابط التخزين الخارجي بلا مقاسات معروفة
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" loading="lazy" className={`w-full object-cover ${ratios[cards.ratio]}`} />
      ) : (
        <span aria-hidden className={`flex w-full items-center justify-center bg-bg text-4xl text-muted ${ratios[cards.ratio]}`}>
          {name.charAt(0)}
        </span>
      )}
      <h3 data-store="product-text" className="font-bold">{name}</h3>
      <p data-store="product-text" className="text-primary">{varies ? t("storefront.from", { price: money(min) }) : money(min)}</p>
      {totalStock(product) === 0 && <span><Badge tone="danger">{t("storefront.outOfStock")}</Badge></span>}
    </Link>
  );
}
