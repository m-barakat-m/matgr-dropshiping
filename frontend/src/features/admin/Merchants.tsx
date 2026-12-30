"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { AdminLayout } from "./AdminLayout";
import { adminApi, withQuery } from "./api";
import { formatDate, formatMoney } from "./format";
import { useAdminAction, useAdminPage } from "./hooks";
import { isCreditLimit, textWithin } from "./model";
import type { AdminMerchant } from "./types";
import { AdminTable } from "./ui";

function MerchantEditForm({
  merchant,
  onDone,
  reload,
}: {
  merchant: AdminMerchant;
  onDone: () => void;
  reload: () => void;
}) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [name, setName] = useState(merchant.name);
  const [active, setActive] = useState(merchant.isActive);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!textWithin(name, 1, 120) || !textWithin(reason, 2, 500)) return;
    void run(
      () => adminApi.patch(`/admin/merchants/${merchant.id}`, { businessName: name.trim(), isActive: active, reason: reason.trim() }),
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
        label={t("admin.merchants.businessName")}
        value={name}
        error={submitted && !textWithin(name, 1, 120) ? t("admin.invalidValue") : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t("admin.active")}
      </label>
      <FormField
        required
        label={t("admin.reason")}
        value={reason}
        error={submitted && !textWithin(reason, 2, 500) ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>{busy ? t("common.loading") : t("common.save")}</Button>
    </form>
  );
}

function CreditLimitForm({
  merchant,
  onDone,
  reload,
}: {
  merchant: AdminMerchant;
  onDone: () => void;
  reload: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { busy, run } = useAdminAction();
  const [limit, setLimit] = useState(merchant.creditLimit);
  const [reset, setReset] = useState(!merchant.limitOverride);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const validLimit = reset || isCreditLimit(limit);
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validLimit || !validReason) return;
    void run(
      () =>
        adminApi.patch(`/admin/merchants/${merchant.id}/credit-limit`, {
          creditLimit: reset ? null : limit.trim(),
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
      <p className="text-sm text-muted">
        {t("admin.merchants.currentBalance")}: {formatMoney(merchant.balance, i18n.language)} |{" "}
        {t("admin.creditLimit")}: {formatMoney(merchant.creditLimit, i18n.language)}
      </p>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={reset} onChange={(event) => setReset(event.target.checked)} />
        {t("admin.merchants.resetLimit")}
      </label>
      {!reset && (
        <FormField
          required
          dir="ltr"
          inputMode="decimal"
          label={t("admin.creditLimit")}
          value={limit}
          error={submitted && !validLimit ? t("admin.invalidLimit") : undefined}
          onChange={(event) => setLimit(event.target.value)}
        />
      )}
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

export function Merchants() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [editing, setEditing] = useState<AdminMerchant | null>(null);
  const [editingLimit, setEditingLimit] = useState<AdminMerchant | null>(null);

  const path = withQuery("/admin/merchants", {
    page,
    limit: 20,
    search,
    isActive: active,
    sort,
  });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminMerchant>(path);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  function resetFilters() {
    setSearchDraft("");
    setSearch("");
    setActive("");
    setSort("-createdAt");
    setPage(1);
  }

  return (
    <AdminLayout title={t("admin.nav.merchants")} description={t("admin.merchants.description")}>
      <form role="search" onSubmit={applySearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField type="search" label={t("common.search")} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        <FormField
          as="select"
          label={t("admin.status")}
          value={active}
          options={[
            { value: "", label: t("admin.all") },
            { value: "true", label: t("admin.active") },
            { value: "false", label: t("admin.suspended") },
          ]}
          onChange={(event) => {
            setActive(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          as="select"
          label={t("admin.sort.label")}
          value={sort}
          options={[
            { value: "-createdAt", label: t("admin.sort.newest") },
            { value: "createdAt", label: t("admin.sort.oldest") },
            { value: "name", label: t("admin.sort.nameAsc") },
            { value: "-stores", label: t("admin.sort.mostStores") },
            { value: "-creditLimit", label: t("admin.sort.highestLimit") },
          ]}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
        />
        <Button type="submit">{t("common.search")}</Button>
        <Button variant="secondary" onClick={resetFilters}>{t("admin.reset")}</Button>
      </form>
      <AdminTable
        caption={t("admin.nav.merchants")}
        columns={[
          { key: "name", header: t("admin.merchant"), render: (row) => <span className="font-bold">{row.name}</span> },
          { key: "email", header: t("admin.email"), hideOnMobile: true, render: (row) => <span dir="ltr">{row.email}</span> },
          { key: "stores", header: t("admin.nav.stores"), render: (row) => row.stores },
          { key: "balance", header: t("admin.merchants.balance"), hideOnMobile: true, render: (row) => formatMoney(row.balance, i18n.language) },
          {
            key: "creditLimit",
            header: t("admin.creditLimit"),
            render: (row) => (
              <span>
                {formatMoney(row.creditLimit, i18n.language)}
                {row.limitOverride && <span className="block text-xs text-muted">{t("admin.merchants.override")}</span>}
              </span>
            ),
          },
          {
            key: "availableCredit",
            header: t("admin.merchants.availableCredit"),
            hideOnMobile: true,
            render: (row) => (
              <span className={Number(row.availableCredit) < 0 ? "text-danger" : ""}>
                {formatMoney(row.availableCredit, i18n.language)}
              </span>
            ),
          },
          { key: "plan", header: t("admin.merchants.plan"), hideOnMobile: true, render: (row) => t(`plans.names.${row.planKey}`, { defaultValue: row.planKey }) },
          {
            key: "isActive",
            header: t("admin.status"),
            render: (row) => (
              <Badge tone={row.isActive ? "success" : "danger"}>{row.isActive ? t("admin.active") : t("admin.suspended")}</Badge>
            ),
          },
          { key: "createdAt", header: t("admin.date"), hideOnMobile: true, render: (row) => formatDate(row.createdAt, i18n.language) },
          {
            key: "actions",
            header: t("admin.actions"),
            render: (row) => (
              <span className="flex flex-wrap gap-2">
                <Button variant="secondary" aria-label={t("admin.merchants.editMerchant", { name: row.name })} onClick={() => setEditing(row)}>
                  {t("admin.edit")}
                </Button>
                <Button variant="secondary" aria-label={t("admin.editLimit", { name: row.name })} onClick={() => setEditingLimit(row)}>
                  {t("admin.creditLimit")}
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
      <Modal open={editing !== null} title={t("admin.merchants.editMerchant", { name: editing?.name ?? "" })} onClose={() => setEditing(null)}>
        {editing && <MerchantEditForm key={editing.id} merchant={editing} onDone={() => setEditing(null)} reload={reload} />}
      </Modal>
      <Modal open={editingLimit !== null} title={t("admin.editLimit", { name: editingLimit?.name ?? "" })} onClose={() => setEditingLimit(null)}>
        {editingLimit && <CreditLimitForm key={editingLimit.id} merchant={editingLimit} onDone={() => setEditingLimit(null)} reload={reload} />}
      </Modal>
    </AdminLayout>
  );
}
