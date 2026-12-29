"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { PAGE_LIMIT, updateOrderStatus } from "./api";
import { downloadCsv } from "@/lib/download";
import { orderColumns } from "./columns";
import { ordersCsv } from "./csv";
import { cairoDay, nextStatuses, statuses, type Order, type StatusChange } from "./model";
import { StatusForm } from "./StatusForm";
import { useOrders } from "./useOrders";

function OrdersContent() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const storeId = useStoreId();
  const permissions = usePermissions();
  const [filter, setFilter] = useState({ status: "", from: "", to: "" });
  const [editing, setEditing] = useState<Order>();
  const [busy, setBusy] = useState(false);
  const { orders, failure, reload } = useOrders(storeId, filter);
  const locale = `${i18n.language}-u-nu-latn`;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const locked = orders?.filter((order) => order.isLocked).length ?? 0;

  const [number, ...rest] = orderColumns(t, locale);
  const columns: Column<Order>[] = [
    number!,
    {
      key: "date",
      header: t("orders.date"),
      value: (row) => cairoDay(row.createdAt),
      render: (row) => date.format(new Date(cairoDay(row.createdAt))),
    },
    ...rest,
  ];
  if (can(permissions, "orders:update_status")) {
    columns.push({
      key: "actions",
      header: t("team.actions"),
      value: () => "",
      render: (row) => row.isLocked || nextStatuses(row.status, can(permissions, "orders:cancel")).length === 0 ? "-" : (
        <Button variant="secondary" onClick={() => setEditing(row)}>{t("orders.changeStatus")}</Button>
      ),
    });
  }

  async function save(change: StatusChange) {
    if (!storeId || !editing) {
      setEditing(undefined);
      return toast(t("orders.notConnected"), "danger");
    }
    setBusy(true);
    try {
      await updateOrderStatus(storeId, editing.id, change);
      setEditing(undefined);
      toast(t("orders.statusSaved"), "success");
      reload();
    } catch (error) {
      // النافذة تغطي الرسالة فتُغلق أولاً
      setEditing(undefined);
      toast(t(errorKey(error)), "danger");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.orders") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.orders")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        {/* الملف يحوي أسماء العملاء وهواتفهم */}
        {can(permissions, "customers:export") && (
          <Button variant="secondary" disabled={!orders?.length} onClick={() => downloadCsv("orders.csv", ordersCsv(orders ?? []))}>
            {t("orders.export")}
          </Button>
        )}
      </div>
      {locked > 0 && <p className="text-warning">{t("orders.lockedHelp", { count: locked })}</p>}
      <p className="text-sm text-muted">{t("reliability.help")}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField as="select" label={t("orders.status.label")} value={filter.status}
          onChange={(event) => setFilter({ ...filter, status: event.target.value })}
          options={[{ value: "", label: t("orders.all") }, ...statuses.map((value) => ({ value, label: t(`orders.status.${value}`) }))]} />
        <FormField type="date" label={t("orders.from")} value={filter.from}
          onChange={(event) => setFilter({ ...filter, from: event.target.value })} />
        <FormField type="date" label={t("orders.to")} value={filter.to}
          onChange={(event) => setFilter({ ...filter, to: event.target.value })} />
      </div>
      {failure ? <ErrorState onRetry={reload} /> : !orders ? <LoadingState /> : (
        <>
          {storeId && orders.length === PAGE_LIMIT && (
            <p className="text-sm text-muted">{t("orders.truncated", { count: PAGE_LIMIT })}</p>
          )}
          <DataTable caption={t("nav.orders")} columns={columns} rows={orders} rowKey={(row) => row.id} />
        </>
      )}
      <Modal open={Boolean(editing)} title={t("orders.changeStatus")} onClose={() => setEditing(undefined)}>
        {editing && (
          <StatusForm key={editing.id} current={editing.status} busy={busy}
            canCancel={can(permissions, "orders:cancel")} onSave={(change) => void save(change)} />
        )}
      </Modal>
    </div>
  );
}

export function Orders() {
  return (
    <DashboardLayout storeName={store.name} requires="orders:read">
      <OrdersContent />
    </DashboardLayout>
  );
}
