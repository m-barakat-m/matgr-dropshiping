"use client";

import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { actionKey } from "@/features/audit/model";
import { Badge } from "@/widgets/Badge";
import { Button } from "@/widgets/Button";
import { FormField } from "@/widgets/FormField";
import { AdminLayout } from "./AdminLayout";
import { withQuery } from "./api";
import { formatDateTime } from "./format";
import { useAdminPage } from "./hooks";
import type { AdminAuditEntry } from "./types";
import { AdminTable } from "./ui";

const adminActions = [
  "merchant.updated",
  "wallet.credit_limit",
  "store.status",
  "topup.approved",
  "topup.rejected",
  "pricing.updated",
  "wallet.credit_tier",
  "notification.sent",
  "theme.review",
  "theme.updated",
  "plan.updated",
  "carrier.updated",
  "platform.updated",
  "integration.ad_updated",
  "integration.ad_deleted",
  "api_key.created",
  "api_key.revoked",
] as const;

export function Audit() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [actorType, setActorType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const path = withQuery("/admin/audit-logs", {
    page,
    limit: 20,
    search,
    action,
    actorType,
    from,
    to,
  });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminAuditEntry>(path);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  const actorLabel = (row: AdminAuditEntry) =>
    row.actorType === "system" ? t("audit.system") : row.actorName || row.actorId.slice(0, 8);

  return (
    <AdminLayout title={t("admin.nav.audit")} description={t("audit.intro")}>
      <form role="search" onSubmit={applySearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField type="search" label={t("common.search")} value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        <FormField
          as="select"
          label={t("admin.audit.action")}
          value={action}
          options={[
            { value: "", label: t("admin.all") },
            ...adminActions.map((value) => ({ value, label: t(actionKey(value), { defaultValue: value }) })),
          ]}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
        />
        <FormField
          as="select"
          label={t("admin.audit.actorType")}
          value={actorType}
          options={[
            { value: "", label: t("admin.all") },
            { value: "platform_admin", label: t("admin.actorTypes.platform_admin") },
            { value: "user", label: t("admin.actorTypes.user") },
            { value: "customer", label: t("admin.actorTypes.customer") },
            { value: "system", label: t("admin.actorTypes.system") },
          ]}
          onChange={(event) => {
            setActorType(event.target.value);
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
            setAction("");
            setActorType("");
            setFrom("");
            setTo("");
            setPage(1);
          }}
        >
          {t("admin.reset")}
        </Button>
      </form>
      <AdminTable
        caption={t("admin.nav.audit")}
        columns={[
          { key: "time", header: t("audit.time"), render: (row) => formatDateTime(row.createdAt, i18n.language) },
          {
            key: "actor",
            header: t("audit.actor"),
            render: (row) => (
              <span className="flex flex-col gap-1">
                <bdi className="font-bold">{actorLabel(row)}</bdi>
                <Badge>{t(`admin.actorTypes.${row.actorType}`, { defaultValue: row.actorType })}</Badge>
              </span>
            ),
          },
          {
            key: "action",
            header: t("audit.action"),
            render: (row) => t(actionKey(row.action), { defaultValue: row.action }),
          },
          { key: "target", header: t("audit.target"), hideOnMobile: true, render: (row) => <bdi dir="ltr" className="text-sm">{row.target}</bdi> },
          {
            key: "metadata",
            header: t("admin.audit.details"),
            hideOnMobile: true,
            render: (row) =>
              Object.keys(row.metadata ?? {}).length > 0 ? (
                <details className="text-xs">
                  <summary className="min-h-11 cursor-pointer content-center text-primary">{t("admin.audit.showDetails")}</summary>
                  <pre dir="ltr" className="max-w-xs overflow-auto whitespace-pre-wrap rounded-md border border-line bg-surface p-2">
                    {JSON.stringify(row.metadata, null, 2)}
                  </pre>
                </details>
              ) : null,
          },
          { key: "ip", header: t("audit.ip"), hideOnMobile: true, render: (row) => (row.ip ? <bdi dir="ltr">{row.ip}</bdi> : "") },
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
