"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { placeName, type Place } from "@/features/geo/api";
import { API_URL } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { ErrorState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { cartRows } from "./cart";
import { emptyAddress, invalidFields, type Address, type AddressField } from "./checkout";
import { localized } from "./model";
import { sampleProducts } from "./sample";
import { StorefrontShell, storePath, useStoreMoney } from "./StorefrontShell";
import { useCart } from "./useCart";
import { useCheckoutPlaces } from "./useCheckoutPlaces";

export function CheckoutView({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const money = useStoreMoney();
  const { lines } = useCart(subdomain);
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [submitted, setSubmitted] = useState(false);
  const places = useCheckoutPlaces(subdomain, address.countryId, address.governorateId);

  const rows = cartRows(lines, sampleProducts);
  const soldOut = rows.some((row) => row.stock === 0);
  const reduced = rows.some((row) => row.stock > 0 && row.line.quantity > row.stock);
  const subtotal = rows.reduce((sum, row) => sum + row.total, 0);
  const invalid = submitted ? invalidFields(address) : [];
  // لا يُرسل الطلب قبل معرفة سعر الشحن
  const blocked = soldOut || (Boolean(address.governorateId) && typeof places.shipping !== "number");

  const change = (patch: Partial<Address>) => setAddress((current) => ({ ...current, ...patch }));
  const error = (field: AddressField) =>
    invalid.includes(field) ? t(field === "phone" ? "tracking.invalidPhone" : "auth.errors.required") : undefined;
  const choices = (list: Place[]) => [
    { value: "", label: t("checkout.choose") },
    ...list.map((place) => ({ value: place.id, label: placeName(place, i18n.language) })),
  ];

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalidFields(address).length || blocked) return;
    // إرسال الطلب بلا عقد بعد
    toast(t("checkout.notSent"), "danger");
  }

  return (
    <StorefrontShell subdomain={subdomain}>
      <h1 className="text-2xl font-bold">{t("checkout.title")}</h1>
      {rows.length === 0 ? (
        <>
          <p className="text-muted">{t("storefront.emptyCart")}</p>
          <Link href={storePath(subdomain)} className="underline">{t("storefront.products")}</Link>
        </>
      ) : (
        <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-4">
          <section aria-label={t("checkout.summary")} className="flex flex-col gap-2 rounded-lg border border-line p-4">
            <ul>
              {rows.map(({ line, product, quantity, total }) => (
                <li key={`${line.slug}:${line.values.join("/")}`} className="flex flex-wrap justify-between gap-2">
                  <span>{[localized(product.name, i18n.language), ...line.values].join(" / ")} × {quantity}</span>
                  <span>{money(total)}</span>
                </li>
              ))}
            </ul>
            <p>{t("checkout.subtotal", { price: money(subtotal) })}</p>
            <div aria-live="polite">
              {typeof places.shipping === "number" && address.governorateId ? (
                <>
                  <p>{t("checkout.shipping", { price: money(places.shipping) })}</p>
                  <p className="text-xl font-bold">{t("checkout.total", { price: money(subtotal + places.shipping) })}</p>
                </>
              ) : places.shipping === null && address.governorateId ? (
                <p className="text-danger">{t("checkout.noShipping")}</p>
              ) : (
                <p className="text-muted">
                  {t(!address.governorateId ? "checkout.pickGovernorate" : places.failure ? "checkout.shippingFailed" : "common.loading")}
                </p>
              )}
            </div>
          </section>

          {(soldOut || reduced) && (
            <p role="alert" className="text-danger">
              {t(soldOut ? "checkout.soldOut" : "checkout.reduced")}{" "}
              <Link href={`${storePath(subdomain)}/cart`} className="underline">{t("storefront.cart")}</Link>
            </p>
          )}
          {places.failure ? <ErrorState onRetry={places.retry} /> : null}

          <FormField required autoComplete="name" label={t("auth.fields.name")} value={address.name}
            onChange={(event) => change({ name: event.target.value })} error={error("name")} />
          <FormField required type="tel" dir="ltr" autoComplete="tel" label={t("tracking.phone")} value={address.phone}
            onChange={(event) => change({ phone: event.target.value })} error={error("phone")} />
          <FormField as="select" required label={t("shipping.country")} options={choices(places.countries)}
            value={address.countryId} error={error("countryId")}
            onChange={(event) => change({ countryId: event.target.value, governorateId: "", city: "" })} />
          <FormField as="select" required label={t("checkout.governorate")} options={choices(places.governorates)}
            value={address.governorateId} error={error("governorateId")}
            onChange={(event) => change({ governorateId: event.target.value, city: "" })} />
          {API_URL ? (
            <FormField as="select" required label={t("checkout.city")} options={choices(places.cities)}
              value={address.city} error={error("city")} onChange={(event) => change({ city: event.target.value })} />
          ) : (
            <FormField required label={t("checkout.city")} value={address.city} error={error("city")}
              onChange={(event) => change({ city: event.target.value })} />
          )}
          <FormField required autoComplete="street-address" label={t("checkout.street")} value={address.street}
            onChange={(event) => change({ street: event.target.value })} error={error("street")} />
          <Button type="submit" disabled={blocked}>{t("checkout.confirm")}</Button>
        </form>
      )}
    </StorefrontShell>
  );
}
