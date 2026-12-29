"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { cairoDay } from "@/features/orders/model";
import { CustomerCell, ReliabilityIndicator } from "@/features/orders/OrderCells";
import { reliability } from "@/features/orders/reliability";
import { ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable, type Column } from "@/widgets/DataTable";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { listCustomers, PAGE_LIMIT } from "./api";
import type { StoreCustomer } from "./model";
import { customers as sample } from "./sample";

function CustomersContent() {
  const { t, i18n } = useTranslation();
  const storeId = useStoreId();
  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const { data: customers, failure, reload } = useResource(storeId, listCustomers, sample);
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";

  const columns: Column<StoreCustomer>[] = [
    {
      key: "customer",
      header: t("orders.customer"),
      value: (row) => `${row.name} ${row.phone}`,
      render: (row) => <CustomerCell customer={row} />,
    },
    {
      key: "reliability",
      header: t("reliability.title"),
      // -1: عميل جديد بلا طلبات سابقة
      value: (row) => reliability(row.history).score ?? -1,
      render: (row) => <ReliabilityIndicator history={row.history} />,
    },
    {
      key: "ordersCount",
      header: t("customers.ordersCount"),
      value: (row) => row.ordersCount,
      render: (row) => number.format(row.ordersCount),
    },
    {
      key: "totalSpent",
      header: t("customers.totalSpent"),
      value: (row) => Number(row.totalSpent),
      render: (row) => new Intl.NumberFormat(locale, { style: "currency", currency: row.currency }).format(Number(row.totalSpent)),
    },
    {
      key: "lastOrderAt",
      header: t("customers.lastOrder"),
      value: (row) => cairoDay(row.lastOrderAt),
      render: (row) => date.format(new Date(cairoDay(row.lastOrderAt))),
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.customers") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.customers")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <p className="text-sm text-muted">{t("customers.help")}</p>
      {unavailable ? <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("customers.unavailable")}</p>
        : failure ? <ErrorState onRetry={reload} />
        : !customers ? <LoadingState /> : (
        <>
          {storeId && customers.length === PAGE_LIMIT && (
            <p className="text-sm text-muted">{t("customers.truncated", { count: PAGE_LIMIT })}</p>
          )}
          <DataTable caption={t("nav.customers")} columns={columns} rows={customers} rowKey={(row) => row.id} />
        </>
      )}
    </div>
  );
}

export function Customers() {
  return (
    <DashboardLayout storeName={store.name} requires="customers:read">
      <CustomersContent />
    </DashboardLayout>
  );
}
