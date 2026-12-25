"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { placeName, type Place } from "@/features/geo/api";
import { Button } from "@/widgets/Button";
import { CheckboxGroup } from "@/widgets/CheckboxGroup";
import { FormField } from "@/widgets/FormField";
import { LoadingState } from "@/widgets/StateViews";
import { takenGovernorates, validateZone, type Zone, type ZoneBody, type ZoneErrors } from "./model";

interface Props {
  initial?: Zone;
  countries: Place[];
  governorates: Record<string, Place[]>;
  zones: Zone[];
  countryId: string;
  onCountry: (countryId: string) => void;
  busy: boolean;
  onSave: (body: ZoneBody) => void;
}

export function ZoneForm({ initial, countries, governorates, zones, countryId, onCountry, busy, onSave }: Props) {
  const { t, i18n } = useTranslation();
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial?.price ?? "");
  const [isActive, setActive] = useState(initial?.isActive ?? true);
  const [selected, setSelected] = useState(initial?.governorateIds ?? []);
  const [errors, setErrors] = useState<ZoneErrors>({});
  const taken = takenGovernorates(zones, initial?.id);
  const list = governorates[countryId];
  const message = (error: ZoneErrors[keyof ZoneErrors]) => error && t(`shipping.errors.${error}`);

  function submit(event: FormEvent) {
    event.preventDefault();
    const body = { countryId, name: name.trim(), price: price.trim(), isActive, governorateIds: selected };
    const found = validateZone(body);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave(body);
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField as="select" label={t("shipping.country")} value={countryId} disabled={Boolean(initial)}
        onChange={(event) => {
          onCountry(event.target.value);
          setSelected([]);
        }}
        options={countries.map((country) => ({ value: country.id, label: placeName(country, i18n.language) }))} />
      <FormField label={t("shipping.zoneName")} value={name} onChange={(event) => setName(event.target.value)} error={message(errors.name)} />
      <FormField inputMode="decimal" dir="ltr" label={t("shipping.price")} value={price}
        onChange={(event) => setPrice(event.target.value)} error={message(errors.price)} />
      {list ? (
        <CheckboxGroup legend={t("shipping.governorates")} selected={selected} onChange={setSelected}
          error={message(errors.governorates)}
          options={list.filter((item) => !taken.has(item.id)).map((item) => ({ value: item.id, label: placeName(item, i18n.language) }))} />
      ) : (
        <LoadingState />
      )}
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={isActive} onChange={(event) => setActive(event.target.checked)} />
        {t("shipping.active")}
      </label>
      <Button type="submit" disabled={busy || !list}>{t("common.save")}</Button>
    </form>
  );
}
