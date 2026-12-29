"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { FormField } from "@/widgets/FormField";
import type { Language } from "@/widgets/Preferences";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { createCategory, listCategories, removeCategory, updateCategory } from "./api";
import { categoryTree, descendants, isSortOrder, type Category } from "./model";
import { sampleCategories } from "./sample";

interface Props {
  languages: Language[];
  defaultLanguage: string;
}

function CategoriesContent({ languages, defaultLanguage }: Props) {
  const { t, i18n } = useTranslation();
  const permissions = usePermissions();
  const creatable = can(permissions, "categories:create");
  const updatable = can(permissions, "categories:update");
  const removable = can(permissions, "categories:delete");
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId, listCategories, sampleCategories);
  const { busy, run } = useAction(storeId, reload);
  const [editing, setEditing] = useState<Category | null>(null);
  const [removing, setRemoving] = useState<Category | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const categories = data ?? [];
  const tree = categoryTree(categories);
  const excluded = editing ? descendants(categories, editing.id) : new Set<string>();
  const nameOf = (name: Record<string, string>) => name[i18n.language] ?? name[defaultLanguage] ?? "";
  const missingName = !names[defaultLanguage]?.trim();

  function fill(category: Category | null) {
    setEditing(category);
    setNames(category?.name ?? {});
    setParentId(category?.parentId ?? "");
    setSortOrder(category ? String(category.sortOrder) : "");
    setSubmitted(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (missingName || !isSortOrder(sortOrder) || busy) return;
    const body = { name: names, parentId: parentId || null, sortOrder: Number(sortOrder || 0) };
    run(async (id) => {
      await (editing ? updateCategory(id, editing.id, body) : createCategory(id, body));
      // يُفرغ النموذج بعد النجاح فقط
      fill(null);
    });
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.categories") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.categories")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      {failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : (
        <ul className="rounded-lg border border-line">
          {tree.map(({ category, depth }) => (
            <li key={category.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3 last:border-b-0" style={{ paddingInlineStart: `${depth + 0.75}rem` }}>
              <span>
                {nameOf(category.name)}
                {category.parentId && (
                  <span className="sr-only">
                    {t("categories.childOf", { name: nameOf(categories.find((item) => item.id === category.parentId)?.name ?? {}) })}
                  </span>
                )}
              </span>
              <span className="flex gap-2">
                {updatable && (
                  <Button variant="secondary" disabled={busy} aria-label={t("categories.edit", { name: nameOf(category.name) })}
                    onClick={() => fill(category)}>
                    {t("categories.editShort")}
                  </Button>
                )}
                {removable && (
                  <Button variant="secondary" disabled={busy} aria-label={t("categories.remove", { name: nameOf(category.name) })}
                    onClick={() => setRemoving(category)}>
                    {t("categories.removeShort")}
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {(editing ? updatable : creatable) && (
        <form noValidate onSubmit={submit} aria-labelledby="new-category" className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <h2 id="new-category" className="text-xl font-bold">{editing ? t("categories.edit", { name: nameOf(editing.name) }) : t("categories.add")}</h2>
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
              ...tree.filter(({ category }) => !excluded.has(category.id)).map(({ category }) => ({ value: category.id, label: nameOf(category.name) }))]} />
          <FormField type="number" min="0" step="1" label={t("categories.sortOrder")} value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            error={submitted && !isSortOrder(sortOrder) ? t("categories.badOrder") : undefined} />
          <Button type="submit" disabled={busy}>{t("common.save")}</Button>
          {editing && <Button variant="secondary" onClick={() => fill(null)}>{t("categories.cancelEdit")}</Button>}
        </form>
      )}
      <ConfirmDialog open={removing !== null} title={t("categories.remove", { name: removing ? nameOf(removing.name) : "" })}
        message={t("categories.removeMessage")} onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (!removing) return;
          const categoryId = removing.id;
          setRemoving(null);
          if (editing?.id === categoryId) fill(null);
          run((id) => removeCategory(id, categoryId));
        }} />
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
