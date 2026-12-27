"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { placeName, type Place } from "@/features/geo/api";
import { API_URL } from "@/lib/api";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { placeOrder, type OrderBody, type PlacedOrder } from "./api";
import { cartRows, orderItems } from "./cart";
import { emptyAddress, invalidFields, type Address, type AddressField } from "./checkout";
import { localized } from "./model";
import { StorefrontShell, storePath, useStoreMoney } from "./StorefrontShell";
import { useCart } from "./useCart";
import { useCheckoutPlaces } from "./useCheckoutPlaces";
import { useIdempotencyKey } from "./useIdempotencyKey";
import { useCartProducts } from "./useStoreProducts";

export function CheckoutView({ subdomain }: { subdomain: string }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { lines, clear } = useCart(subdomain);
  const products = useCartProducts(subdomain, lines.map((line) => line.slug));
  const money = useStoreMoney(products.data?.[0]?.currency);
  const [coupon, setCoupon] = useState("");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const keyFor = useIdempotencyKey();
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [submitted, setSubmitted] = useState(false);
  const places = useCheckoutPlaces(subdomain, address.countryId, address.governorateId);

  const rows = cartRows(lines, products.data ?? []);
  const loading = lines.length > 0 && rows.length === 0 && !products.data;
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

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (invalidFields(address).length || blocked || sending.current) return;
    if (!API_URL) return toast(t("checkout.notSent"), "danger");
    const body: OrderBody = {
      customer: { name: address.name.trim(), phone: address.phone.trim() },
      shippingAddress: { governorateId: address.governorateId, cityId: address.city, street: address.street.trim() },
      items: orderItems(rows),
      couponCode: coupon.trim().toUpperCase() || undefined,
    };
    // المرجع يمنع الإرسال المزدوج قبل إعادة الرسم
    sending.current = true;
    setBusy(true);
    try {
      setPlaced(await placeOrder(subdomain, keyFor(JSON.stringify(body)), body));
      clear();
    } catch (error) {
      toast(t(errorKey(error)), "danger");
      products.reload();
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (placed) {
    return (
      <StorefrontShell subdomain={subdomain}>
        <section role="status" className="flex max-w-xl flex-col gap-2 rounded-lg border border-line p-4">
          <h1 className="text-2xl font-bold">{t("checkout.placed", { number: placed.number })}</h1>
          {Number(placed.discount) > 0 && <p>{t("checkout.discount", { price: money(Number(placed.discount)) })}</p>}
          <p>{t("checkout.shipping", { price: money(Number(placed.shippingFee)) })}</p>
          <p className="text-xl font-bold">{t("checkout.total", { price: money(Number(placed.total)) })}</p>
          <Link href={`${storePath(subdomain)}/track`} className="underline">{t("tracking.title")}</Link>
        </section>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell subdomain={subdomain}>
      <h1 className="text-2xl font-bold">{t("checkout.title")}</h1>
      {products.failure ? <ErrorState onRetry={products.reload} /> : loading ? <LoadingState /> : rows.length === 0 ? (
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
          <FormField dir="ltr" autoComplete="off" maxLength={30} label={t("checkout.coupon")} value={coupon}
            onChange={(event) => setCoupon(event.target.value)} />
          <Button type="submit" disabled={blocked || busy}>{t("checkout.confirm")}</Button>
        </form>
      )}
    </StorefrontShell>
  );
}
