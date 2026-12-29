"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { AdminLayout } from "./AdminLayout";
import { withQuery } from "./api";
import { formatDateTime, formatMoney } from "./format";
import { useAdminPage, useAdminResource } from "./hooks";
import type { AdminOrder, AdminStore } from "./types";
import { AdminTable } from "./ui";

const statuses = ["pending", "confirmed", "processing", "shipped", "delivered", "returned", "cancelled", "refunded"] as const;

const statusTone = (status: string): BadgeTone => {
  if (status === "delivered") return "success";
  if (status === "cancelled" || status === "returned" || status === "refunded") return "danger";
  if (status === "pending") return "warning";
  return "neutral";
};

export function Orders() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [storeId, setStoreId] = useState("");
  const [locked, setLocked] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const storesResource = useAdminResource<AdminStore[]>(withQuery("/admin/stores", { limit: 100 }));
  const stores = storesResource.data ?? [];

  const path = withQuery("/admin/orders", {
    page,
    limit: 20,
    search,
    status,
    storeId,
    isLocked: locked,
    from,
    to,
  });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminOrder>(path);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  return (
    <AdminLayout title={t("admin.nav.orders")} description={t("admin.orders.description")}>
      <form role="search" onSubmit={applySearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField type="search" label={t("common.search")} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        <FormField
          as="select"
          label={t("admin.status")}
          value={status}
          options={[
            { value: "", label: t("admin.all") },
            ...statuses.map((value) => ({ value, label: t(`orders.status.${value}`) })),
          ]}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          as="select"
          label={t("admin.store")}
          value={storeId}
          options={[
            { value: "", label: t("admin.all") },
            ...stores.map((store) => ({ value: store.id, label: store.name })),
          ]}
          onChange={(event) => {
            setStoreId(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          as="select"
          label={t("admin.orders.locked")}
          value={locked}
          options={[
            { value: "", label: t("admin.all") },
            { value: "true", label: t("admin.orders.lockedOnly") },
            { value: "false", label: t("admin.orders.unlockedOnly") },
          ]}
          onChange={(event) => {
            setLocked(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          type="date"
          label={t("admin.audit.from")}
          value={from}
          onChange={(event) => {
            setFrom(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          type="date"
          label={t("admin.audit.to")}
          value={to}
          onChange={(event) => {
            setTo(event.target.value);
            setPage(1);
          }}
        />
        <Button type="submit">{t("common.search")}</Button>
        <Button
          variant="secondary"
          onClick={() => {
            setSearchDraft("");
            setSearch("");
            setStatus("");
            setStoreId("");
            setLocked("");
            setFrom("");
            setTo("");
            setPage(1);
          }}
        >
          {t("admin.reset")}
        </Button>
      </form>
      <AdminTable
        caption={t("admin.nav.orders")}
        columns={[
          { key: "number", header: t("admin.orders.number"), render: (row) => <bdi dir="ltr" className="font-bold">{row.number}</bdi> },
          {
            key: "store",
            header: t("admin.store"),
            render: (row) => (
              <span className="flex flex-col">
                <span>{row.storeName}</span>
                <bdi dir="ltr" className="text-xs text-muted">{row.storeSubdomain}</bdi>
              </span>
            ),
          },
          {
            key: "customer",
            header: t("admin.orders.customer"),
            hideOnMobile: true,
            render: (row) =>
              row.customer ? (
                <span className="flex flex-col">
                  <span>{row.customer.name}</span>
                  <bdi dir="ltr" className="text-sm text-muted">{row.customer.phone}</bdi>
                </span>
              ) : (
                <span className="text-muted">{t("admin.orders.hiddenCustomer")}</span>
              ),
          },
          {
            key: "status",
            header: t("admin.status"),
            render: (row) => (
              <Badge tone={statusTone(row.status)}>{t(`orders.status.${row.status}`, { defaultValue: row.status })}</Badge>
            ),
          },
          { key: "total", header: t("admin.orders.total"), render: (row) => formatMoney(row.total, i18n.language, row.currency) },
          { key: "items", header: t("admin.orders.items"), hideOnMobile: true, render: (row) => row.itemsCount },
          {
            key: "locked",
            header: t("admin.orders.locked"),
            hideOnMobile: true,
            render: (row) => (row.isLocked ? <Badge tone="warning">{t("admin.orders.lockedOnly")}</Badge> : ""),
          },
          { key: "createdAt", header: t("admin.date"), hideOnMobile: true, render: (row) => formatDateTime(row.createdAt, i18n.language) },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        loading={loading}
        failure={failure}
        onRetry={reload}
        meta={meta}
        onPage={setPage}
      />
    </AdminLayout>
  );
}
