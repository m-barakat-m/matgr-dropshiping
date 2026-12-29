"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { AdminLayout } from "./AdminLayout";
import { adminApi, withQuery } from "./api";
import { formatDate, formatMoney } from "./format";
import { useAdminAction, useAdminPage } from "./hooks";
import { isMoney, textWithin } from "./model";
import type { AdminTheme, ThemeStatus } from "./types";
import { AdminTable } from "./ui";

const statusTone: Record<ThemeStatus, BadgeTone> = { pending: "warning", approved: "success", rejected: "danger" };

function ThemeReviewForm({ theme, onDone, reload }: { theme: AdminTheme; onDone: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [approve, setApprove] = useState(theme.status !== "rejected");
  const [price, setPrice] = useState(theme.priceEgp);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validPrice = isMoney(price);
  const trimmed = reason.trim();
  const validReason = approve ? trimmed.length <= 500 : textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validPrice || !validReason) return;
    void run(
      () =>
        adminApi.patch(`/admin/themes/${theme.id}/review`, {
          approve,
          priceEgp: price.trim(),
          ...(trimmed ? { reason: trimmed } : {}),
        }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        {t("admin.themes.reviewHint", { slug: theme.slug, owner: theme.ownerName ?? t("admin.themes.platform") })}
      </p>
      <FormField
        as="select"
        label={t("admin.themes.decision")}
        value={approve ? "approve" : "reject"}
        options={[
          { value: "approve", label: t("admin.approve") },
          { value: "reject", label: t("admin.reject") },
        ]}
        onChange={(event) => setApprove(event.target.value === "approve")}
      />
      <FormField
        required
        dir="ltr"
        inputMode="decimal"
        label={t("admin.themes.price")}
        value={price}
        error={submitted && !validPrice ? t("admin.invalidValue") : undefined}
        onChange={(event) => setPrice(event.target.value)}
      />
      <FormField
        required={!approve}
        label={approve ? t("admin.themes.note") : t("admin.themes.rejectReason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("common.save")}</Button>
    </form>
  );
}

function ThemeEditForm({ theme, onDone, reload }: { theme: AdminTheme; onDone: () => void; reload: () => void }) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [price, setPrice] = useState(theme.priceEgp);
  const [active, setActive] = useState(theme.isActive);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validPrice = isMoney(price);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validPrice || !validReason) return;
    void run(
      () =>
        adminApi.patch(`/admin/themes/${theme.id}`, {
          priceEgp: price.trim(),
          isActive: active,
          reason: reason.trim(),
        }),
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
        dir="ltr"
        inputMode="decimal"
        label={t("admin.themes.price")}
        value={price}
        error={submitted && !validPrice ? t("admin.invalidValue") : undefined}
        onChange={(event) => setPrice(event.target.value)}
      />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t("admin.themes.active")}
      </label>
      <FormField
        required
        label={t("admin.reason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("common.save")}</Button>
    </form>
  );
}

export function Themes() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [reviewing, setReviewing] = useState<AdminTheme | null>(null);
  const [editing, setEditing] = useState<AdminTheme | null>(null);

  const path = withQuery("/admin/themes", { page, limit: 20, search, status });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminTheme>(path);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  return (
    <AdminLayout title={t("admin.nav.themes")} description={t("admin.themes.description")}>
      <form role="search" onSubmit={applySearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField type="search" label={t("common.search")} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        <FormField
          as="select"
          label={t("admin.status")}
          value={status}
          options={[
            { value: "", label: t("admin.all") },
            { value: "pending", label: t("admin.themes.statuses.pending") },
            { value: "approved", label: t("admin.themes.statuses.approved") },
            { value: "rejected", label: t("admin.themes.statuses.rejected") },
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
        caption={t("admin.nav.themes")}
        columns={[
          {
            key: "slug",
            header: t("admin.themes.slug"),
            render: (row) => (
              <span className="flex flex-col">
                <bdi dir="ltr" className="font-bold">{row.slug}</bdi>
                <span className="text-xs text-muted" dir="ltr">{row.version}</span>
              </span>
            ),
          },
          { key: "owner", header: t("admin.themes.owner"), hideOnMobile: true, render: (row) => row.ownerName ?? t("admin.themes.platform") },
          {
            key: "status",
            header: t("admin.status"),
            render: (row) => (
              <Badge tone={statusTone[row.status]}>{t(`admin.themes.statuses.${row.status}`)}</Badge>
            ),
          },
          { key: "price", header: t("admin.themes.price"), render: (row) => formatMoney(row.priceEgp, i18n.language) },
          {
            key: "isActive",
            header: t("admin.themes.active"),
            hideOnMobile: true,
            render: (row) => (
              <Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? t("admin.themes.active") : t("admin.themes.inactive")}</Badge>
            ),
          },
          { key: "purchases", header: t("admin.themes.purchases"), hideOnMobile: true, render: (row) => row.purchasesCount },
          { key: "createdAt", header: t("admin.date"), hideOnMobile: true, render: (row) => formatDate(row.createdAt, i18n.language) },
          {
            key: "actions",
            header: t("admin.actions"),
            render: (row) => (
              <span className="flex flex-wrap gap-2">
                <Button variant="secondary" aria-label={t("admin.themes.reviewItem", { slug: row.slug })} onClick={() => setReviewing(row)}>
                  {t("admin.themes.review")}
                </Button>
                <Button variant="secondary" aria-label={t("admin.themes.editItem", { slug: row.slug })} onClick={() => setEditing(row)}>
                  {t("admin.edit")}
                </Button>
              </span>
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
      <Modal open={reviewing !== null} title={t("admin.themes.reviewTitle", { slug: reviewing?.slug ?? "" })} onClose={() => setReviewing(null)}>
        {reviewing && <ThemeReviewForm key={reviewing.id} theme={reviewing} onDone={() => setReviewing(null)} reload={reload} />}
      </Modal>
      <Modal open={editing !== null} title={t("admin.themes.editTitle", { slug: editing?.slug ?? "" })} onClose={() => setEditing(null)}>
        {editing && <ThemeEditForm key={editing.id} theme={editing} onDone={() => setEditing(null)} reload={reload} />}
      </Modal>
    </AdminLayout>
  );
}
