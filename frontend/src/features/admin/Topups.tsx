"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { DataTable } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { useToast } from "@/widgets/Toast";
import { AdminLayout } from "./AdminLayout";
import { safeReceipt } from "./model";
import { topups } from "./sample";

type Topup = (typeof topups)[number];

function RejectForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!reason.trim()) return;
    onDone();
    toast(t("admin.notSaved"), "danger");
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField required label={t("admin.rejectReason")} value={reason}
        error={submitted && !reason.trim() ? t("auth.errors.required") : undefined}
        onChange={(event) => setReason(event.target.value)} />
      <Button type="submit">{t("admin.reject")}</Button>
    </form>
  );
}

export function Topups() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [approving, setApproving] = useState<Topup | null>(null);
  const [rejecting, setRejecting] = useState<Topup | null>(null);
  const locale = `${i18n.language}-u-nu-latn`;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EGP" });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

  return (
    <AdminLayout title="topups">
      <DataTable
        caption={t("admin.topups")}
        columns={[
          { key: "merchant", header: t("admin.merchant"), value: (row) => row.merchant },
          { key: "amount", header: t("admin.amount"), value: (row) => row.amount, render: (row) => money.format(row.amount) },
          { key: "method", header: t("admin.method"), value: (row) => t(`admin.methods.${row.method}`) },
          {
            key: "sender", header: t("admin.sender"), value: (row) => `${row.senderName} ${row.senderPhone}`,
            render: (row) => <span>{row.senderName} <span dir="ltr">{row.senderPhone}</span></span>,
          },
          { key: "createdAt", header: t("admin.date"), value: (row) => row.createdAt, render: (row) => date.format(new Date(row.createdAt)) },
          {
            key: "receipt", header: t("admin.receipt"), value: (row) => row.receiptImageUrl,
            render: (row) => {
              const href = safeReceipt(row.receiptImageUrl);
              return href
                ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{t("admin.openReceipt")}</a>
                : <span className="text-muted">{t("admin.noReceipt")}</span>;
            },
          },
          {
            key: "actions", header: t("admin.actions"), value: () => "",
            render: (row) => (
              <span className="flex flex-wrap gap-2">
                <Button aria-label={t("admin.approveItem", { name: row.merchant })} onClick={() => setApproving(row)}>
                  {t("admin.approve")}
                </Button>
                <Button variant="secondary" aria-label={t("admin.rejectItem", { name: row.merchant })} onClick={() => setRejecting(row)}>
                  {t("admin.reject")}
                </Button>
              </span>
            ),
          },
        ]}
        rows={topups}
        rowKey={(row) => row.id}
      />
      <ConfirmDialog open={approving !== null} title={t("admin.approveItem", { name: approving?.merchant ?? "" })}
        message={t("admin.approveMessage", { amount: money.format(approving?.amount ?? 0) })}
        onClose={() => setApproving(null)}
        onConfirm={() => {
          setApproving(null);
          toast(t("admin.notSaved"), "danger");
        }} />
      <Modal open={rejecting !== null} title={t("admin.rejectItem", { name: rejecting?.merchant ?? "" })} onClose={() => setRejecting(null)}>
        {rejecting && <RejectForm key={rejecting.id} onDone={() => setRejecting(null)} />}
      </Modal>
    </AdminLayout>
  );
}
