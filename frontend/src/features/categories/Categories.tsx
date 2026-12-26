"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { useToast } from "@/widgets/Toast";
import { categoryTree, isSortOrder } from "./model";
import { sampleCategories } from "./sample";

interface Props {
  languages: Language[];
  defaultLanguage: string;
}

function CategoriesContent({ languages, defaultLanguage }: Props) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const creatable = can(usePermissions(), "categories:create");
  const [names, setNames] = useState<Record<string, string>>({});
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const tree = categoryTree(sampleCategories);
  const nameOf = (name: Record<string, string>) => name[i18n.language] ?? name[defaultLanguage] ?? "";
  const missingName = !names[defaultLanguage]?.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (missingName || !isSortOrder(sortOrder)) return;
    // الحفظ بلا عقد بعد
    toast(t("categories.notSaved"), "danger");
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.categories") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.categories")}</h1>
        <Badge tone="warning">{t("dashboard.sample")}</Badge>
      </div>
      <ul className="rounded-lg border border-line">
        {tree.map(({ category, depth }) => (
          <li key={category.id} className="border-b border-line p-3 last:border-b-0" style={{ paddingInlineStart: `${depth + 0.75}rem` }}>
            {nameOf(category.name)}
            {category.parentId && (
              <span className="sr-only">
                {t("categories.childOf", { name: nameOf(sampleCategories.find((item) => item.id === category.parentId)?.name ?? {}) })}
              </span>
            )}
          </li>
        ))}
      </ul>
      {creatable && (
        <form noValidate onSubmit={submit} aria-labelledby="new-category" className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <h2 id="new-category" className="text-xl font-bold">{t("categories.add")}</h2>
          {languages.map((language) => {
            const required = language.code === defaultLanguage;
            return (
              <FormField key={language.code} dir="auto" lang={language.code} required={required}
                label={t(required ? "categories.name" : "categories.nameOptional", { language: language.name })}
                value={names[language.code] ?? ""}
                onChange={(event) => setNames((current) => ({ ...current, [language.code]: event.target.value }))}
                error={required && submitted && missingName ? t("auth.errors.required") : undefined} />
            );
          })}
          <FormField as="select" label={t("categories.parent")} value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            options={[{ value: "", label: t("categories.noParent") },
              ...tree.map(({ category }) => ({ value: category.id, label: nameOf(category.name) }))]} />
          <FormField type="number" min="0" step="1" label={t("categories.sortOrder")} value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            error={submitted && !isSortOrder(sortOrder) ? t("categories.badOrder") : undefined} />
          <Button type="submit">{t("common.save")}</Button>
        </form>
      )}
    </div>
  );
}

export function Categories(props: Props) {
  return (
    <DashboardLayout storeName={store.name} requires="categories:read">
      <CategoriesContent {...props} />
    </DashboardLayout>
  );
}
