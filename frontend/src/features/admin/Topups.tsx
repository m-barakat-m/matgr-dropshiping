"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { AdminLayout } from "./AdminLayout";
import { adminApi, withQuery } from "./api";
import { formatDateTime, formatMoney } from "./format";
import { useAdminAction, useAdminPage } from "./hooks";
import { safeReceipt, textWithin } from "./model";
import type { AdminTopup, TopupStatus } from "./types";
import { AdminTable } from "./ui";

const statusTone: Record<TopupStatus, BadgeTone> = { pending: "warning", approved: "success", rejected: "danger" };

function RejectForm({ topup, onDone, reload }: { topup: AdminTopup; onDone: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validReason) return;
    void run(
      () => adminApi.patch(`/admin/wallet/topup-requests/${topup.id}`, { approve: false, reason: reason.trim() }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FormField
        required
        label={t("admin.rejectReason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("admin.reject")}</Button>
    </form>
  );
}

export function Topups() {
  const { t, i18n } = useTranslation();
  const { busy, run } = useAdminAction();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("pending");
  const [approving, setApproving] = useState<AdminTopup | null>(null);
  const [rejecting, setRejecting] = useState<AdminTopup | null>(null);

  const path = withQuery("/admin/wallet/topup-requests", { page, limit: 20, search, status });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminTopup>(path);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  function approve(topup: AdminTopup) {
    void run(
      () => adminApi.patch(`/admin/wallet/topup-requests/${topup.id}`, { approve: true }),
      () => {
        setApproving(null);
        reload();
      },
    );
  }

  return (
    <AdminLayout title={t("admin.nav.topups")} description={t("admin.topups.description")}>
      <form role="search" onSubmit={applySearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField type="search" label={t("common.search")} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        <FormField
          as="select"
          label={t("admin.status")}
          value={status}
          options={[
            { value: "", label: t("admin.all") },
            { value: "pending", label: t("admin.topupStatus.pending") },
            { value: "approved", label: t("admin.topupStatus.approved") },
            { value: "rejected", label: t("admin.topupStatus.rejected") },
          ]}
          onChange={(event) => {
            setStatus(event.target.value);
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
            setPage(1);
          }}
        >
          {t("admin.reset")}
        </Button>
      </form>
      <AdminTable
        caption={t("admin.nav.topups")}
        columns={[
          { key: "merchant", header: t("admin.merchant"), render: (row) => <span className="font-bold">{row.merchant}</span> },
          { key: "amount", header: t("admin.amount"), render: (row) => formatMoney(row.amount, i18n.language) },
          { key: "method", header: t("admin.method"), hideOnMobile: true, render: (row) => t(`admin.methods.${row.method}`, { defaultValue: row.method }) },
          {
            key: "sender",
            header: t("admin.sender"),
            hideOnMobile: true,
            render: (row) => (
              <span className="flex flex-col">
                <span>{row.senderName}</span>
                <bdi dir="ltr" className="text-sm text-muted">{row.senderPhone}</bdi>
              </span>
            ),
          },
          {
            key: "status",
            header: t("admin.status"),
            render: (row) => (
              <span className="flex flex-col gap-1">
                <Badge tone={statusTone[row.status]}>{t(`admin.topupStatus.${row.status}`)}</Badge>
                {row.rejectionReason && <span className="text-xs text-muted">{row.rejectionReason}</span>}
              </span>
            ),
          },
          { key: "createdAt", header: t("admin.date"), hideOnMobile: true, render: (row) => formatDateTime(row.createdAt, i18n.language) },
          {
            key: "receipt",
            header: t("admin.receipt"),
            render: (row) => {
              const href = safeReceipt(row.receiptImageUrl);
              return href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                  {t("admin.openReceipt")}
                </a>
              ) : (
                <span className="text-muted">{t("admin.noReceipt")}</span>
              );
            },
          },
          {
            key: "actions",
            header: t("admin.actions"),
            render: (row) =>
              row.status === "pending" ? (
                <span className="flex flex-wrap gap-2">
                  <Button aria-label={t("admin.approveItem", { name: row.merchant })} disabled={busy} onClick={() => setApproving(row)}>
                    {t("admin.approve")}
                  </Button>
                  <Button variant="secondary" aria-label={t("admin.rejectItem", { name: row.merchant })} disabled={busy} onClick={() => setRejecting(row)}>
                    {t("admin.reject")}
                  </Button>
                </span>
              ) : (
                <span className="text-sm text-muted">{row.reviewedAt ? formatDateTime(row.reviewedAt, i18n.language) : ""}</span>
              ),
          },
        ]}
        rows={rows}
        rowKey={(row) => row.id}
        loading={loading}
        failure={failure}
        onRetry={reload}
        meta={meta}
        onPage={setPage}
      />
      <ConfirmDialog
        open={approving !== null}
        title={t("admin.approveItem", { name: approving?.merchant ?? "" })}
        message={t("admin.approveMessage", { amount: formatMoney(approving?.amount ?? 0, i18n.language) })}
        onClose={() => setApproving(null)}
        onConfirm={() => {
          if (approving) approve(approving);
        }}
      />
      <Modal open={rejecting !== null} title={t("admin.rejectItem", { name: rejecting?.merchant ?? "" })} onClose={() => setRejecting(null)}>
        {rejecting && <RejectForm key={rejecting.id} topup={rejecting} onDone={() => setRejecting(null)} reload={reload} />}
      </Modal>
    </AdminLayout>
  );
}
