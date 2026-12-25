"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { listCountries, placeName, type Place } from "@/features/geo/api";
import { sampleCountries } from "@/features/geo/sample";
import { useGovernorates } from "@/features/geo/useGovernorates";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/widgets/StateViews";
import { createZone, getShipping, removeCountry, removeZone, setCountryPrice, updateZone } from "./api";
import { isPrice, type Shipping as Data, type Zone } from "./model";
import { sampleShipping } from "./sample";
import { ZoneForm } from "./ZoneForm";

interface Removal {
  name: string;
  action: (storeId: string) => Promise<unknown>;
}

function ShippingView({ data, countries, storeId, reload }: {
  data: Data;
  countries: Place[];
  storeId: string | undefined;
  reload: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { busy, run } = useAction(storeId, reload);
  const first = countries[0]?.id ?? "";
  const [countryId, setCountryId] = useState(first);
  const [price, setPrice] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [editing, setEditing] = useState<{ zone?: Zone; countryId: string }>();
  const [removing, setRemoving] = useState<Removal>();
  const governorates = useGovernorates(storeId, [
    ...new Set([...data.zones.map((zone) => zone.countryId), ...(editing ? [editing.countryId] : [])]),
  ]);
  const countryName = (id: string) => placeName(countries.find((country) => country.id === id), i18n.language, id);
  const governorateName = (zone: Zone, id: string) =>
    placeName(governorates[zone.countryId]?.find((item) => item.id === id), i18n.language, "…");

  function savePrice(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!isPrice(price)) return;
    void run((id) => setCountryPrice(id, countryId, price.trim()), () => {
      setPrice("");
      setSubmitted(false);
    });
  }

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.shipping") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.shipping")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <p className="text-muted">{t("shipping.help")}</p>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("shipping.countryPrices")}</h2>
        {data.countries.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
            {data.countries.map((item) => (
              <li key={item.countryId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="font-bold">{countryName(item.countryId)}</span>
                <span className="flex items-center gap-3">
                  <span dir="ltr">{item.price}</span>
                  <Button variant="secondary" disabled={busy}
                    aria-label={t("shipping.deleteItem", { name: countryName(item.countryId) })}
                    onClick={() => setRemoving({ name: countryName(item.countryId), action: (id) => removeCountry(id, item.countryId) })}>
                    {t("shipping.delete")}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <form noValidate onSubmit={savePrice} className="grid max-w-2xl items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <FormField as="select" label={t("shipping.country")} value={countryId} onChange={(event) => setCountryId(event.target.value)}
            options={countries.map((country) => ({ value: country.id, label: placeName(country, i18n.language) }))} />
          <FormField inputMode="decimal" dir="ltr" label={t("shipping.price")} value={price}
            onChange={(event) => setPrice(event.target.value)}
            error={submitted && !isPrice(price) ? t("shipping.errors.price") : undefined} />
          <span className="sm:mt-7">
            <Button type="submit" disabled={busy || !countryId}>{t("shipping.savePrice")}</Button>
          </span>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{t("shipping.zones")}</h2>
          <Button onClick={() => setEditing({ countryId: first })} disabled={!first}>{t("shipping.addZone")}</Button>
        </div>
        {data.zones.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="grid gap-3 xl:grid-cols-2">
            {data.zones.map((zone) => (
              <li key={zone.id} className="flex flex-col gap-2 rounded-lg border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{zone.name}</h3>
                  <Badge tone={zone.isActive ? "success" : "warning"}>{t(zone.isActive ? "shipping.active" : "shipping.inactive")}</Badge>
                </div>
                <p className="text-muted">
                  {countryName(zone.countryId)} · {t("shipping.price")}: <span dir="ltr">{zone.price}</span>
                </p>
                <ul aria-label={t("shipping.governorates")} className="flex flex-wrap gap-2">
                  {zone.governorateIds.map((id) => (
                    <li key={id}><Badge>{governorateName(zone, id)}</Badge></li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  <Button variant="secondary" aria-label={t("shipping.editItem", { name: zone.name })}
                    onClick={() => setEditing({ zone, countryId: zone.countryId })}>{t("shipping.edit")}</Button>
                  <Button variant="secondary" disabled={busy} aria-label={t("shipping.deleteItem", { name: zone.name })}
                    onClick={() => setRemoving({ name: zone.name, action: (id) => removeZone(id, zone.id) })}>
                    {t("shipping.delete")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={Boolean(editing)} title={t(editing?.zone ? "shipping.editZone" : "shipping.addZone")} onClose={() => setEditing(undefined)}>
        {editing && (
          <ZoneForm initial={editing.zone} countries={countries} governorates={governorates} zones={data.zones}
            countryId={editing.countryId} onCountry={(id) => setEditing({ ...editing, countryId: id })} busy={busy}
            onSave={(body) => void run(
              (id) => (editing.zone ? updateZone(id, editing.zone.id, body) : createZone(id, body)),
              () => setEditing(undefined),
            )} />
        )}
      </Modal>
      <ConfirmDialog open={Boolean(removing)} title={t("shipping.delete")}
        message={removing ? t("shipping.deleteMessage", { name: removing.name }) : ""}
        onClose={() => setRemoving(undefined)}
        onConfirm={() => removing && void run(removing.action, () => setRemoving(undefined))} />
    </div>
  );
}

function ShippingContent() {
  const storeId = useStoreId();
  const shipping = useResource(storeId, getShipping, sampleShipping);
  const countries = useResource(storeId, listCountries, sampleCountries);
  if (shipping.failure || countries.failure) {
    return <ErrorState onRetry={() => { shipping.reload(); countries.reload(); }} />;
  }
  if (!shipping.data || !countries.data) return <LoadingState />;
  return <ShippingView data={shipping.data} countries={countries.data} storeId={storeId} reload={shipping.reload} />;
}

export function Shipping() {
  return (
    <DashboardLayout storeName={store.name} requires="shipping:manage">
      <ShippingContent />
    </DashboardLayout>
  );
}
