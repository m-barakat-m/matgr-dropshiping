"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FileField } from "@/widgets/FileField";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { useToast } from "@/widgets/Toast";
import { categories } from "./sample";
import { buildVariants, type ProductOption } from "./variants";

const card = "flex flex-col gap-3 rounded-lg border border-line p-4";

export function ProductForm({ languages, defaultLanguage }: { languages: Language[]; defaultLanguage: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [names, setNames] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [options, setOptions] = useState<ProductOption[]>([
    { name: "", values: "" },
    { name: "", values: "" },
  ]);
  const variants = buildVariants(options);
  const missingName = !names[defaultLanguage]?.trim();

  function setOption(index: number, patch: Partial<ProductOption>) {
    setOptions((current) => current.map((option, i) => (i === index ? { ...option, ...patch } : option)));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    // الحفظ ينتظر عقود المنتجات في docs/02-api-contracts.md
    if (!missingName) toast(t("products.notConnected"), "danger");
  }

  return (
    <DashboardLayout storeName={store.name}>
      <form noValidate onSubmit={submit} className="mx-auto flex max-w-3xl flex-col gap-4 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.products"), href: "/dashboard/products" }, { label: t("products.add") }]} />
        <h1 className="text-2xl font-bold">{t("products.add")}</h1>

        <section className={card}>
          {languages.map((language) => {
            const required = language.code === defaultLanguage;
            return (
              <FormField
                key={language.code}
                dir="auto"
                lang={language.code}
                required={required}
                label={t(required ? "products.nameRequired" : "products.nameOptional", { language: language.name })}
                value={names[language.code] ?? ""}
                onChange={(event) => setNames((current) => ({ ...current, [language.code]: event.target.value }))}
                error={required && submitted && missingName ? t("auth.errors.required") : undefined}
              />
            );
          })}
          <FormField
            as="select"
            label={t("products.category")}
            options={categories.map((value) => ({ value, label: t(`products.categories.${value}`) }))}
          />
          <FileField label={t("products.images")} accept="image/*" multiple />
        </section>

        <section className={`${card} sm:grid sm:grid-cols-2`}>
          <FormField type="number" min="0" step="0.01" inputMode="decimal" label={t("products.price")} />
          <FormField type="number" min="0" step="1" inputMode="numeric" label={t("products.stock")} />
        </section>

        <section className={card}>
          <h2 className="text-xl font-bold">{t("products.variants")}</h2>
          {options.map((option, index) => (
            <div key={index} className="grid gap-3 sm:grid-cols-2">
              <FormField
                label={t("products.optionName", { number: index + 1 })}
                value={option.name}
                onChange={(event) => setOption(index, { name: event.target.value })}
              />
              <FormField
                label={t("products.optionValues", { number: index + 1 })}
                value={option.values}
                onChange={(event) => setOption(index, { values: event.target.value })}
              />
            </div>
          ))}
          {variants.length > 0 && (
            <ul className="flex flex-col gap-3">
              {variants.map((variant) => (
                <li key={variant} className="grid items-end gap-3 border-t border-line pt-3 sm:grid-cols-3">
                  <span className="font-bold">{variant}</span>
                  <FormField type="number" min="0" step="0.01" label={t("products.variantPrice", { variant })} />
                  <FormField type="number" min="0" step="1" label={t("products.variantStock", { variant })} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <Button type="submit">{t("showcase.save")}</Button>
      </form>
    </DashboardLayout>
  );
}
