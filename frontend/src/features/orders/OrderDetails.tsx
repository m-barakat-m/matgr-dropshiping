"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId, useStoreName } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { ApiError } from "@/lib/api";
import { useAction } from "@/lib/useAction";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { Modal } from "@/widgets/Modal";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getOrder, updateOrderStatus } from "./api";
import { addressLines, itemName, nextStatuses } from "./model";
import { CustomerCell, ReliabilityIndicator, StatusBadge } from "./OrderCells";
import { sampleDetails } from "./sample";
import { StatusForm } from "./StatusForm";

function DetailsContent({ orderId }: { orderId: string }) {
  const { t, i18n } = useTranslation();
  const storeId = useStoreId();
  const storeName = useStoreName();
  const permissions = usePermissions();
  const [editing, setEditing] = useState(false);
  const load = useCallback((id: string) => getOrder(id, orderId), [orderId]);
  const sample = storeId ? undefined : sampleDetails(orderId);
  const { data: order, failure, reload } = useResource(storeId, load, sample);
  const { busy, run } = useAction(storeId, reload);

  const missing = (!storeId && !order) || (failure instanceof ApiError && failure.code === "NOT_FOUND");
  if (missing) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <p role="alert">{t("errors.NOT_FOUND")}</p>
        <Link href="/dashboard/orders" className="underline">{t("nav.orders")}</Link>
      </div>
    );
  }
  if (failure) return <ErrorState onRetry={reload} />;
  if (!order) return <LoadingState />;

  const locale = `${i18n.language}-u-nu-latn`;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: order.currency });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
  const title = t("orders.details.title", { number: order.number });
  const canChange = can(permissions, "orders:update_status") && !order.isLocked
    && nextStatuses(order.status, can(permissions, "orders:cancel")).length > 0;
  const lines = addressLines(order.shippingAddress);
  const card = "flex flex-col gap-2 rounded-lg border border-line p-4";

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <div className="print:hidden">
        <Breadcrumbs items={[
          { label: t("nav.overview"), href: "/dashboard" },
          { label: t("nav.orders"), href: "/dashboard/orders" },
          { label: title },
        ]} />
      </div>
      {/* ترويسة الفاتورة: تظهر في الورق فقط */}
      {storeName && <p className="hidden text-xl font-bold print:block">{storeName}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{title}</h1>
        <span className="print:hidden"><StatusBadge status={order.status} /></span>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        <span className="flex flex-wrap gap-3 print:hidden">
          {canChange && <Button onClick={() => setEditing(true)}>{t("orders.changeStatus")}</Button>}
          {/* الطلب المحجوب بلا بيانات عميل، فلا فاتورة له */}
          {can(permissions, "invoices:print") && !order.isLocked && (
            <Button variant="secondary" onClick={() => window.print()}>{t("orders.details.print")}</Button>
          )}
        </span>
      </div>
      <p className="text-muted">{date.format(new Date(order.createdAt))}</p>
      {order.isLocked && <p className="text-warning">{t("orders.details.locked")}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold">{t("orders.customer")}</h2>
          <CustomerCell customer={order.customer} />
          {order.customer?.history && <div className="print:hidden"><ReliabilityIndicator history={order.customer.history} /></div>}
        </section>
        <section className={card}>
          <h2 className="font-bold">{t("orders.details.address")}</h2>
          {lines.length === 0 ? <p className="text-muted">{t("orders.details.noAddress")}</p>
            : lines.map((line, index) => <p key={index}>{line}</p>)}
        </section>
      </div>
      <section className={card}>
        <h2 className="font-bold">{t("orders.details.items")}</h2>
        <ul className="flex flex-col divide-y divide-line">
          {order.items.map((item, index) => (
            <li key={`${item.variantId ?? item.productId}-${index}`} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{itemName(item.name, i18n.language)}</span>
              <span className="text-muted">{item.quantity} × {money.format(Number(item.unitPrice))}</span>
            </li>
          ))}
        </ul>
        {/* الإجمالي من الخادم، وقد يشمل الشحن */}
        <p className="border-t border-line pt-2 font-bold">{t("orders.total")}: {money.format(Number(order.total))}</p>
      </section>
      <Modal open={editing} title={t("orders.changeStatus")} onClose={() => setEditing(false)}>
        {editing && (
          <StatusForm current={order.status} busy={busy} canCancel={can(permissions, "orders:cancel")}
            onSave={(change) => void run((id) => updateOrderStatus(id, order.id, change), () => setEditing(false))} />
        )}
      </Modal>
    </div>
  );
}

export function OrderDetails({ orderId }: { orderId: string }) {
  return (
    <DashboardLayout storeName={store.name} requires="orders:read">
      <DetailsContent orderId={orderId} />
    </DashboardLayout>
  );
}
