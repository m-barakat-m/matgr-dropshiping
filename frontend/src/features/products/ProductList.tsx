"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable, type Column } from "@/widgets/DataTable";
import { LOW_STOCK, products } from "./sample";

type Product = (typeof products)[number];

function stockState(stock: number) {
  if (stock === 0) return { key: "out", tone: "danger" } as const;
  if (stock <= LOW_STOCK) return { key: "low", tone: "warning" } as const;
  return { key: "in", tone: "success" } as const;
}

export function ProductList() {
  const { t, i18n } = useTranslation();
  const columns = useMemo<Column<Product>[]>(() => {
    const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: store.currency });
    return [
      { key: "name", header: t("products.name"), value: (row) => row.name },
      { key: "category", header: t("products.category"), value: (row) => t(`products.categories.${row.category}`) },
      { key: "price", header: t("products.price"), value: (row) => row.price, render: (row) => money.format(row.price) },
      {
        key: "stock",
        header: t("products.stock"),
        value: (row) => row.stock,
        render: (row) => {
          const state = stockState(row.stock);
          return <Badge tone={state.tone}>{t(`products.stockState.${state.key}`, { count: row.stock })}</Badge>;
        },
      },
    ];
  }, [t, i18n.language]);

  return (
    <DashboardLayout storeName={store.name} requires="products:read">
      <div className="flex flex-col gap-4 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.products") }]} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{t("nav.products")}</h1>
            <Badge tone="warning">{t("dashboard.sample")}</Badge>
          </div>
          <Link href="/dashboard/products/new" className="flex min-h-11 items-center rounded-md bg-primary px-4 text-on-primary">
            {t("products.add")}
          </Link>
        </div>
        <DataTable caption={t("nav.products")} columns={columns} rows={[...products]} rowKey={(row) => row.id} />
      </div>
    </DashboardLayout>
  );
}
