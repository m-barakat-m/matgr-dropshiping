"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { findVariant, initialSelection, localized, type StoreProduct } from "./model";
import { StorefrontShell, useStoreMoney } from "./StorefrontShell";

/** أقل من ذلك يظهر العدد المتبقي للعميل */
const FEW_LEFT = 5;

export function ProductView({ subdomain, product }: { subdomain: string; product: StoreProduct }) {
  const { t, i18n } = useTranslation();
  const money = useStoreMoney();
  const [selection, setSelection] = useState(() => initialSelection(product));
  const variant = findVariant(product, selection);
  const price = Number(variant?.finalPrice ?? product.basePrice);
  const stock = variant?.stock ?? product.stock ?? 0;

  return (
    <StorefrontShell subdomain={subdomain}>
      <article className="flex max-w-xl flex-col gap-4">
        <h1 className="text-2xl font-bold">{localized(product.name, i18n.language)}</h1>
        <p className="text-muted">{localized(product.description, i18n.language)}</p>
        {product.options.map((option, index) => (
          <fieldset key={index} className="flex flex-col gap-2">
            <legend className="mb-2 font-bold">{localized(option.name, i18n.language)}</legend>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => (
                <label
                  key={value}
                  className="flex min-h-11 items-center gap-2 rounded-lg border border-input px-4 has-checked:border-primary has-checked:font-bold"
                >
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
        <div aria-live="polite" className="flex flex-wrap items-center gap-3">
          <p className="text-2xl font-bold">{money(price)}</p>
          {stock === 0 ? (
            <Badge tone="danger">{t("storefront.outOfStock")}</Badge>
          ) : (
            <Badge tone={stock < FEW_LEFT ? "warning" : "success"}>
              {stock < FEW_LEFT ? t("storefront.left", { count: stock }) : t("storefront.inStock")}
            </Badge>
          )}
        </div>
      </article>
    </StorefrontShell>
  );
}
