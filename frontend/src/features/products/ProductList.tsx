"use client";

import Link from "next/link";
import { useState } from "react";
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
import { DataTable, type Column } from "@/widgets/DataTable";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { deleteProduct, listProducts, PAGE_LIMIT } from "./api";
import { toRow, type ProductRow } from "./model";
import { LOW_STOCK, products } from "./sample";

function stockState(stock: number) {
  if (stock === 0) return { key: "out", tone: "danger" } as const;
  if (stock <= LOW_STOCK) return { key: "low", tone: "warning" } as const;
  return { key: "in", tone: "success" } as const;
}

function ProductsContent() {
  const { t, i18n } = useTranslation();
  const storeId = useStoreId();
  const permissions = usePermissions();
  const { data, failure, reload } = useResource(storeId, listProducts, null);
  const { busy, run } = useAction(storeId, reload);
  const [removing, setRemoving] = useState<ProductRow>();
  // دون متجر (وضع المعاينة) تُعرض العينة
  const rows: ProductRow[] | undefined = storeId ? data?.map((item) => toRow(item, i18n.language)) : [...products];
  // عملة المتجر لا تأتي من /auth/me بعد
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: store.currency });

  const columns: Column<ProductRow>[] = [
    {
      key: "name",
      header: t("products.name"),
      value: (row) => row.name,
      render: (row) => (
        <span className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- نطاق التخزين يُضبط عند النشر */}
          {row.image && <img src={row.image} alt="" width={40} height={40} className="size-10 rounded-md border border-line object-cover" />}
          {row.name}
        </span>
      ),
    },
    ...(storeId ? [] : [{
      key: "category",
      header: t("products.category"),
      value: (row: ProductRow) => t(`products.categories.${row.category}`),
    }]),
    { key: "price", header: t("products.price"), value: (row) => row.price, render: (row) => money.format(row.price) },
    {
      key: "stock",
      header: t("products.stock"),
      value: (row) => row.stock ?? -1,
      render: (row) => {
        if (row.stock === null) return "-";
        const state = stockState(row.stock);
        return <Badge tone={state.tone}>{t(`products.stockState.${state.key}`, { count: row.stock })}</Badge>;
      },
    },
  ];
  const updatable = Boolean(storeId) && can(permissions, "products:update");
  const removable = can(permissions, "products:delete");
  if (updatable || removable) {
    columns.push({
      key: "actions",
      header: t("team.actions"),
      value: () => "",
      render: (row) => (
        <span className="flex flex-wrap gap-2">
          {updatable && (
            <Link href={`/dashboard/products/${row.id}`} aria-label={t("products.editItem", { name: row.name })}
              className="flex min-h-11 items-center rounded-md border border-input bg-surface px-4">
              {t("products.edit")}
            </Link>
          )}
          {removable && (
            <Button variant="secondary" disabled={busy} aria-label={t("products.deleteItem", { name: row.name })}
              onClick={() => setRemoving(row)}>
              {t("products.delete")}
            </Button>
          )}
        </span>
      ),
    });
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.products") }]} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{t("nav.products")}</h1>
          {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        </div>
        {can(permissions, "products:create") && (
          <Link href="/dashboard/products/new" className="flex min-h-11 items-center rounded-md bg-primary px-4 text-on-primary">
            {t("products.add")}
          </Link>
        )}
      </div>
      {failure ? <ErrorState onRetry={reload} /> : !rows ? <LoadingState /> : (
        <>
          {storeId && rows.length === PAGE_LIMIT && (
            <p className="text-sm text-muted">{t("products.truncated", { count: PAGE_LIMIT })}</p>
          )}
          <DataTable caption={t("nav.products")} columns={columns} rows={rows} rowKey={(row) => row.id} />
        </>
      )}
      <ConfirmDialog open={Boolean(removing)} title={t("products.delete")}
        message={removing ? t("products.deleteMessage", { name: removing.name }) : ""}
        onClose={() => setRemoving(undefined)}
        onConfirm={() => removing && void run((id) => deleteProduct(id, removing.id), () => setRemoving(undefined))} />
    </div>
  );
}

export function ProductList() {
  return (
    <DashboardLayout storeName={store.name} requires="products:read">
      <ProductsContent />
    </DashboardLayout>
  );
}
