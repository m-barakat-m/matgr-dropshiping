"use client";

import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@/widgets/DataTable";
import { actionKey, type AuditEntry } from "./model";

export function AuditTable({ rows }: { rows: AuditEntry[] }) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(`${i18n.language}-u-nu-latn`, { dateStyle: "medium", timeStyle: "short" });
  const actor = (row: AuditEntry) => (row.actorType === "system" ? t("audit.system") : row.actorName ?? row.actorId?.slice(0, 8) ?? "");
  const action = (row: AuditEntry) => t(actionKey(row.action), { defaultValue: row.action });
  const columns: Column<AuditEntry>[] = [
    { key: "createdAt", header: t("audit.time"), value: (row) => row.createdAt, render: (row) => date.format(new Date(row.createdAt)) },
    { key: "actor", header: t("audit.actor"), value: actor, render: (row) => <bdi>{actor(row)}</bdi> },
    { key: "action", header: t("audit.action"), value: action },
    { key: "target", header: t("audit.target"), value: (row) => row.target, render: (row) => <bdi>{row.target}</bdi> },
  ];
  if (rows.some((row) => row.ip)) {
    columns.push({ key: "ip", header: t("audit.ip"), value: (row) => row.ip ?? "", render: (row) => <span dir="ltr">{row.ip}</span> });
  }

  return <DataTable caption={t("nav.audit")} columns={columns} rows={rows} rowKey={(row) => row.id} />;
}
