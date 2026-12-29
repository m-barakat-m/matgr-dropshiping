"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { quantityOf, stockOf } from "@/features/storefront/cart";
import { findVariant, initialSelection, localized, type StoreProduct } from "@/features/storefront/model";
import { useStoreMoney } from "@/features/storefront/StorefrontShell";
import { useCart } from "@/features/storefront/useCart";
import { useCartProducts } from "@/features/storefront/useStoreProducts";
import { Button } from "@/widgets/Button";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { ThemeFrame, type Layout, type ThemedProps } from "./ThemeFrame";

const view: Record<Layout["card"], { page: string; media: string; info: string; price: string; value: string }> = {
  portrait: {
    page: "grid gap-12 lg:grid-cols-2",
    media: "aspect-[3/4] bg-surface",
    info: "flex flex-col gap-6 self-start lg:sticky lg:top-6",
    price: "text-2xl tracking-widest",
    value: "border-b-2 border-line",
  },
  dense: {
    page: "grid gap-3 lg:grid-cols-[2fr_1fr]",
    media: "aspect-video rounded-md bg-surface",
    info: "flex flex-col gap-3 self-start rounded-md border-2 border-primary p-4",
    price: "text-3xl font-bold text-primary",
    value: "rounded-sm border border-line",
  },
  soft: {
    page: "mx-auto flex w-full max-w-xl flex-col items-center gap-6 text-center",
    media: "aspect-square w-3/4 rounded-full bg-surface shadow-md",
    info: "flex w-full flex-col items-center gap-4 rounded-lg bg-surface p-6",
    price: "text-2xl font-bold text-primary",
    value: "rounded-full border border-line",
  },
};

function Details({ subdomain, product, card }: { subdomain: string; product: StoreProduct; card: Layout["card"] }) {
  const { t, i18n } = useTranslation();
  const money = useStoreMoney(product.currency);
  const toast = useToast();
  const { lines, set } = useCart(subdomain);
  const [selection, setSelection] = useState(() => initialSelection(product));
  const price = Number(findVariant(product, selection)?.finalPrice ?? product.basePrice);
  const stock = stockOf(product, selection);
  const inCart = quantityOf(lines, product.slug, selection);
  const style = view[card];

  function addToCart() {
    set({ slug: product.slug, values: selection }, inCart + 1);
    toast(t("storefront.added"), "success");
  }

  return (
    <article className={style.page}>
      <div aria-hidden className={style.media} />
      <div className={style.info}>
        <h1 className="text-3xl font-bold">{localized(product.name, i18n.language)}</h1>
        <p className="text-muted">{localized(product.description, i18n.language)}</p>
        {product.options.map((option, index) => (
          <fieldset key={index}>
            <legend className="mb-2 font-bold">{localized(option.name, i18n.language)}</legend>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => (
                <label key={value} className={`flex min-h-11 items-center gap-2 px-4 has-checked:border-primary has-checked:font-bold ${style.value}`}>
                  <input
                    type="radio"
                    name={`option-${index}`}
                    checked={selection[index] === value}
                    onChange={() => setSelection((current) => current.map((item, i) => (i === index ? value : item)))}
                  />
                  <span dir="auto">{value}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <p aria-live="polite" className={style.price}>{money(price)}</p>
        {stock === 0 && <p className="text-danger">{t("storefront.outOfStock")}</p>}
        <Button disabled={inCart >= stock} onClick={addToCart}>{t("storefront.addToCart")}</Button>
        {stock > 0 && inCart >= stock && <p className="text-muted">{t("storefront.maxInCart")}</p>}
      </div>
    </article>
  );
}

export function ThemedProduct({ slug, productBase, ...frame }: ThemedProps & { slug: string }) {
  const { t } = useTranslation();
  const { data, failure, reload } = useCartProducts(frame.subdomain, [slug]);
  const product = data?.find((item) => item.slug === slug);

  return (
    <ThemeFrame {...frame}>
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : null}
      {data && !product && <p className="text-muted">{t("storefront.noProducts")}</p>}
      {product && <Details key={product.slug} subdomain={frame.subdomain} product={product} card={frame.layout.card} />}
    </ThemeFrame>
  );
}
