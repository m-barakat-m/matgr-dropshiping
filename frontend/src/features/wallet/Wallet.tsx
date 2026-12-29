"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { DataTable, type Column } from "@/widgets/DataTable";
import { StatCard } from "@/widgets/StatCard";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getBalance, listTopups, listTransactions } from "./api";
import type { Topup, Transaction } from "./model";
import { topups, transactions, wallet } from "./sample";
import { TopupForm } from "./TopupForm";

const tones: Record<Topup["status"], BadgeTone> = { pending: "warning", approved: "success", rejected: "danger" };

/** المحفظة لحساب المالك، ومعرف المتجر يحدد فقط وضع الاتصال */
function WalletContent() {
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId, getBalance, wallet);
  const requests = useResource(storeId, listTopups, topups);
  const history = useResource(storeId, listTransactions, transactions);
  const { t, i18n } = useTranslation();
  // الخادم لا يقدم المحفظة (REQUIREMENTS.md البند 5)
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";
  const locale = `${i18n.language}-u-nu-latn`;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EGP" });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const when: Column<Topup | Transaction> = {
    key: "createdAt", header: t("audit.time"), value: (row) => row.createdAt, render: (row) => date.format(new Date(row.createdAt)),
  };
  const amount: Column<Topup | Transaction> = {
    key: "amount", header: t("wallet.amount"), value: (row) => Number(row.amount),
    render: (row) => <bdi>{money.format(Number(row.amount))}</bdi>,
  };
  const requestColumns: Column<Topup>[] = [
    when,
    { key: "method", header: t("wallet.method"), value: (row) => t(`wallet.methods.${row.method}`) },
    amount,
    {
      key: "status",
      header: t("orders.status.label"),
      value: (row) => t(`wallet.status.${row.status}`),
      render: (row) => <Badge tone={tones[row.status]}>{t(`wallet.status.${row.status}`)}</Badge>,
    },
  ];
  const historyColumns: Column<Transaction>[] = [
    when,
    { key: "type", header: t("wallet.type"), value: (row) => t(`wallet.types.${row.type}`, { defaultValue: row.type }) },
    amount,
  ];

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.wallet") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.wallet")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      {unavailable ? (
        <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("wallet.unavailable")}</p>
      ) : failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label={t("stats.wallet")} value={money.format(Number(data.balance))} />
            <StatCard label={t("wallet.available")} value={money.format(Number(data.availableCredit))} />
            <StatCard label={t("wallet.limit")} value={money.format(Number(data.creditLimit))} />
          </div>
          {Number(data.balance) < 0 && <p className="text-warning">{t("wallet.negative")}</p>}
          {data.lockedOrders > 0 && (
            <p role="status" className="text-danger">
              {t("wallet.locked", { number: data.lockedOrders })}{" "}
              <Link href="/dashboard/orders" className="underline">{t("nav.orders")}</Link>
            </p>
          )}
          <TopupForm connected={Boolean(storeId)} onSent={requests.reload} />
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">{t("wallet.requests")}</h2>
            {requests.failure ? <ErrorState onRetry={requests.reload} /> : !requests.data ? <LoadingState />
              : <DataTable caption={t("wallet.requests")} columns={requestColumns} rows={requests.data} rowKey={(row) => row.id} />}
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">{t("wallet.history")}</h2>
            {history.failure ? <ErrorState onRetry={history.reload} /> : !history.data ? <LoadingState />
              : <DataTable caption={t("wallet.history")} columns={historyColumns} rows={history.data} rowKey={(row) => row.id} />}
          </section>
        </>
      )}
    </div>
  );
}

export function Wallet() {
  return (
    <DashboardLayout storeName={store.name} requires="wallet:read">
      <WalletContent />
    </DashboardLayout>
  );
}
