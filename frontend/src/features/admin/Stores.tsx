"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { Modal } from "@/widgets/Modal";
import { AdminLayout } from "./AdminLayout";
import { adminApi, withQuery } from "./api";
import { formatDate } from "./format";
import { useAdminAction, useAdminPage } from "./hooks";
import { textWithin } from "./model";
import type { AdminStore } from "./types";
import { AdminTable } from "./ui";

function StoreStatusForm({
  store,
  onDone,
  reload,
}: {
  store: AdminStore;
  onDone: () => void;
  reload: () => void;
}) {
  const { t } = useTranslation();
  const { busy, run } = useAdminAction();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const next = store.status === "active" ? "suspended" : "active";
  const validReason = textWithin(reason, 2, 500);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!validReason) return;
    void run(
      () => adminApi.patch(`/admin/stores/${store.id}/status`, { status: next, reason: reason.trim() }),
      () => {
        onDone();
        reload();
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        {next === "suspended" ? t("admin.stores.suspendHint") : t("admin.stores.activateHint")}
      </p>
      <FormField
        required
        label={t("admin.reason")}
        value={reason}
        error={submitted && !validReason ? t("admin.reasonInvalid") : undefined}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button type="submit" disabled={busy}>
        {busy ? t("common.loading") : next === "suspended" ? t("admin.stores.suspend") : t("admin.stores.activate")}
      </Button>
    </form>
  );
}

export function Stores() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [toggling, setToggling] = useState<AdminStore | null>(null);

  const path = withQuery("/admin/stores", { page, limit: 20, search, status });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminStore>(path);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  return (
    <AdminLayout title={t("admin.nav.stores")} description={t("admin.stores.description")}>
      <form role="search" onSubmit={applySearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField type="search" label={t("common.search")} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        <FormField
          as="select"
          label={t("admin.status")}
          value={status}
          options={[
            { value: "", label: t("admin.all") },
            { value: "active", label: t("admin.active") },
            { value: "suspended", label: t("admin.suspended") },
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
        caption={t("admin.nav.stores")}
        columns={[
          { key: "name", header: t("admin.store"), render: (row) => <span className="font-bold">{row.name}</span> },
          { key: "subdomain", header: t("admin.subdomain"), render: (row) => <bdi dir="ltr">{row.subdomain}</bdi> },
          { key: "merchant", header: t("admin.merchant"), render: (row) => row.merchant },
          {
            key: "status",
            header: t("admin.status"),
            render: (row) => (
              <Badge tone={row.status === "active" ? "success" : "danger"}>
                {row.status === "active" ? t("admin.active") : t("admin.suspended")}
              </Badge>
            ),
          },
          { key: "currency", header: t("admin.stores.currency"), hideOnMobile: true, render: (row) => row.currency },
          { key: "locale", header: t("admin.stores.locale"), hideOnMobile: true, render: (row) => row.defaultLocale },
          { key: "createdAt", header: t("admin.date"), hideOnMobile: true, render: (row) => formatDate(row.createdAt, i18n.language) },
          {
            key: "actions",
            header: t("admin.actions"),
            render: (row) => (
              <Button
                variant="secondary"
                aria-label={t("admin.stores.toggleItem", { name: row.name })}
                onClick={() => setToggling(row)}
              >
                {row.status === "active" ? t("admin.stores.suspend") : t("admin.stores.activate")}
              </Button>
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
      <Modal
        open={toggling !== null}
        title={t(toggling?.status === "active" ? "admin.stores.suspendTitle" : "admin.stores.activateTitle", { name: toggling?.name ?? "" })}
        onClose={() => setToggling(null)}
      >
        {toggling && <StoreStatusForm key={toggling.id} store={toggling} onDone={() => setToggling(null)} reload={reload} />}
      </Modal>
    </AdminLayout>
  );
}
