"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { cartRows } from "./cart";
import { localized } from "./model";
import { StorefrontShell, storePath, useStoreMoney } from "./StorefrontShell";
import { useCart } from "./useCart";
import { useCartProducts } from "./useStoreProducts";

export function CartView({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const { lines, set } = useCart(subdomain);
  const { data, failure, reload } = useCartProducts(subdomain, lines.map((line) => line.slug));
  const money = useStoreMoney(data?.[0]?.currency);
  const rows = cartRows(lines, data ?? []);
  const loading = lines.length > 0 && rows.length === 0 && !data;

  return (
    <StorefrontShell subdomain={subdomain}>
      <h1 className="text-2xl font-bold">{t("storefront.cart")}</h1>
      {failure ? <ErrorState onRetry={reload} /> : loading ? <LoadingState /> : rows.length === 0 ? (
        <>
          <p className="text-muted">{t("storefront.emptyCart")}</p>
          <Link href={storePath(subdomain)} className="underline">{t("storefront.products")}</Link>
        </>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {rows.map(({ line, product, stock, price, quantity, total }) => {
              const name = [localized(product.name, i18n.language), ...line.values].join(" / ");
              return (
                <li key={`${line.slug}:${line.values.join("/")}`} data-store="card" className="flex flex-col gap-3 rounded-lg border border-line p-4">
                  <h2 className="text-xl font-bold">{name}</h2>
                  <p className="text-muted">{money(price)}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    {stock === 0 ? (
                      <Badge tone="danger">{t("storefront.outOfStock")}</Badge>
                    ) : (
                      <>
                        <Button variant="secondary" aria-label={t("storefront.decrease", { name })}
                          disabled={quantity === 1} onClick={() => set(line, quantity - 1)}>-</Button>
                        <span aria-live="polite">{t("storefront.quantity", { count: quantity })}</span>
                        <Button variant="secondary" aria-label={t("storefront.increase", { name })}
                          disabled={quantity >= stock} onClick={() => set(line, quantity + 1)}>+</Button>
                      </>
                    )}
                    <Button variant="secondary" aria-label={t("storefront.removeItem", { name })} onClick={() => set(line, 0)}>
                      {t("storefront.remove")}
                    </Button>
                    <p className="ms-auto font-bold">{money(total)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-2xl font-bold">
            {t("storefront.total", { price: money(rows.reduce((sum, row) => sum + row.total, 0)) })}
          </p>
          <Link href={`${storePath(subdomain)}/checkout`} className="underline">{t("checkout.title")}</Link>
        </>
      )}
    </StorefrontShell>
  );
}
