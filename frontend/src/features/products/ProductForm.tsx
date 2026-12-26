"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FileField } from "@/widgets/FileField";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { useToast } from "@/widgets/Toast";
import { createProduct } from "./api";
import { draftError, isMoney, toProductBody, type ProductDraft } from "./payload";
import { categories } from "./sample";
import { buildVariants, parseValues, resolvePrice, valueKey, type ProductOption } from "./variants";

const card = "flex flex-col gap-3 rounded-lg border border-line p-4";

const priceProps = { type: "number", min: "0.01", step: "0.01", inputMode: "decimal" } as const;

function ProductFields({ languages, defaultLanguage }: { languages: Language[]; defaultLanguage: string }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const router = useRouter();
  const storeId = useStoreId();
  const [busy, setBusy] = useState(false);
  const [stock, setStock] = useState("");
  const [stockByVariant, setStockByVariant] = useState<Record<string, string>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [options, setOptions] = useState<ProductOption[]>([
    { name: "", values: "" },
    { name: "", values: "" },
  ]);
  const [base, setBase] = useState("");
  const [byValue, setByValue] = useState<Record<string, string>>({});
  const [byVariant, setByVariant] = useState<Record<string, string>>({});
  const variants = buildVariants(options);
  const missingPrice = !isMoney(base);
  const draft: ProductDraft = { names, base, stock, options, byValue, byVariant, stockByVariant };
  const problem = draftError(draft);
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: store.currency });
  const missingName = !names[defaultLanguage]?.trim();

  function setOption(index: number, patch: Partial<ProductOption>) {
    setOptions((current) => current.map((option, i) => (i === index ? { ...option, ...patch } : option)));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (missingName || missingPrice || problem) return;
    if (!storeId) return toast(t("common.notConnected"), "danger");
    setBusy(true);
    try {
      await createProduct(storeId, toProductBody(draft));
      toast(t("common.saved"), "success");
      router.push("/dashboard/products");
    } catch (error) {
      toast(t(errorKey(error)), "danger");
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="mx-auto flex max-w-3xl flex-col gap-4 p-4 pt-0">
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
        {/* رفع الصور والتصنيفات بلا عقد بعد، فيظهران في المعاينة فقط */}
        {!storeId && (
          <>
            <FormField
              as="select"
              label={t("products.category")}
              options={categories.map((value) => ({ value, label: t(`products.categories.${value}`) }))}
            />
            <FileField label={t("products.images")} accept="image/*" multiple />
          </>
        )}
      </section>

      <section className={`${card} sm:grid sm:grid-cols-2`}>
        <FormField
          {...priceProps}
          required
          label={t("products.basePrice")}
          value={base}
          onChange={(event) => setBase(event.target.value)}
          error={submitted && missingPrice ? t("products.priceRequired") : undefined}
        />
        {/* مع وجود variants يكون المخزون لكل منها */}
        {variants.length === 0 && (
          <FormField type="number" min="0" step="1" inputMode="numeric" label={t("products.stock")}
            value={stock} onChange={(event) => setStock(event.target.value)} />
        )}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">{t("products.variants")}</h2>
        {options.map((option, index) => (
          <div key={index} className="flex flex-col gap-3 border-b border-line pb-3">
            <div className="grid gap-3 sm:grid-cols-2">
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
            <div className="grid gap-3 sm:grid-cols-4">
              {parseValues(option.values).map((value) => {
                const key = valueKey(index, value);
                return (
                  <FormField
                    key={key}
                    {...priceProps}
                    label={t("products.valuePrice", { value })}
                    value={byValue[key] ?? ""}
                    onChange={(event) => setByValue((current) => ({ ...current, [key]: event.target.value }))}
                  />
                );
              })}
            </div>
          </div>
        ))}
        {variants.length > 0 && (
          <>
            <p className="text-sm text-muted">{t("products.priceHelp")}</p>
            <ul className="flex flex-col gap-3">
              {variants.map((variant) => {
                const price = resolvePrice(variant, { base, byValue, byVariant });
                return (
                  <li key={variant.label} className="grid items-end gap-3 border-t border-line pt-3 sm:grid-cols-3">
                    <div>
                      <p className="font-bold">{variant.label}</p>
                      <p className="text-sm text-muted">
                        {price === undefined ? t("products.noPrice") : t("products.finalPrice", { price: money.format(price) })}
                      </p>
                    </div>
                    <FormField
                      {...priceProps}
                      label={t("products.variantPrice", { variant: variant.label })}
                      value={byVariant[variant.label] ?? ""}
                      onChange={(event) => setByVariant((current) => ({ ...current, [variant.label]: event.target.value }))}
                    />
                    <FormField type="number" min="0" step="1" inputMode="numeric" label={t("products.variantStock", { variant: variant.label })}
                      value={stockByVariant[variant.label] ?? ""}
                      onChange={(event) => setStockByVariant((current) => ({ ...current, [variant.label]: event.target.value }))} />
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {submitted && problem && <p role="alert" className="text-danger">{t(`products.errors.${problem}`)}</p>}
      <Button type="submit" disabled={busy}>{t("showcase.save")}</Button>
    </form>
  );
}

export function ProductForm(props: { languages: Language[]; defaultLanguage: string }) {
  return (
    <DashboardLayout storeName={store.name} requires="products:create">
      <ProductFields {...props} />
    </DashboardLayout>
  );
}
