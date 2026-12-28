"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { Button } from "@/widgets/Button";
import { DataTable, type Column } from "@/widgets/DataTable";
import { FileField } from "@/widgets/FileField";
import { FormField } from "@/widgets/FormField";
import { StatCard } from "@/widgets/StatCard";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { useToast } from "@/widgets/Toast";
import { getBalance } from "./api";
import { topups, wallet } from "./sample";

type Topup = (typeof topups)[number];
const tones: Record<Topup["status"], BadgeTone> = { pending: "warning", approved: "success", rejected: "danger" };

/** المحفظة لحساب المالك، ومعرف المتجر يحدد فقط وضع الاتصال */
function WalletContent() {
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId, getBalance, wallet);
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [submitted, setSubmitted] = useState(false);
  // الخادم لا يقدم المحفظة بعد (REQUIREMENTS.md البند 5)
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";
  const invalid = !(Number(amount) > 0);
  const money = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { style: "currency", currency: "EGP" });
  const columns: Column<Topup>[] = [
    { key: "method", header: t("wallet.method"), value: (row) => t(`wallet.methods.${row.method}`) },
    { key: "amount", header: t("wallet.amount"), value: (row) => row.amount, render: (row) => money.format(row.amount) },
    {
      key: "status",
      header: t("orders.status.label"),
      value: (row) => t(`wallet.status.${row.status}`),
      render: (row) => <Badge tone={tones[row.status]}>{t(`wallet.status.${row.status}`)}</Badge>,
    },
  ];

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!invalid) toast(t("wallet.notConnected"), "danger");
  }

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
        </>
      )}

      {!unavailable && (
        <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-3 rounded-lg border border-line p-4">
          <h2 className="text-xl font-bold">{t("wallet.topup")}</h2>
          <FormField as="select" label={t("wallet.method")} options={(["vodafone_cash", "instapay"] as const).map((value) => ({ value, label: t(`wallet.methods.${value}`) }))} />
          <FormField type="number" min="1" inputMode="decimal" required label={t("wallet.amount")} value={amount}
            onChange={(event) => setAmount(event.target.value)} error={submitted && invalid ? t("wallet.invalidAmount") : undefined} />
          <FormField label={t("wallet.senderName")} />
          <FormField type="tel" dir="ltr" label={t("wallet.senderPhone")} />
          <FileField label={t("wallet.receipt")} accept="image/*" />
          <Button type="submit">{t("wallet.send")}</Button>
        </form>
      )}

      {/* سجل الطلبات بلا عقد بعد، فيظهر في المعاينة فقط */}
      {!storeId && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("wallet.requests")}</h2>
          <DataTable caption={t("wallet.requests")} columns={columns} rows={[...topups]} rowKey={(row) => row.id} />
        </section>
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
