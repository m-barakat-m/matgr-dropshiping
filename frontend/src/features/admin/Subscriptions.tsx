"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { FormField } from "@/widgets/FormField";
import { AdminLayout } from "./AdminLayout";
import { withQuery } from "./api";
import { formatDateTime, formatMoney } from "./format";
import { useAdminPage } from "./hooks";
import type { AdminSubscription } from "./types";
import { AdminTable } from "./ui";

export function Subscriptions() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [active, setActive] = useState("");
  const path = withQuery("/admin/subscriptions", { page, limit: 20, active });
  const { rows, meta, failure, loading, reload } = useAdminPage<AdminSubscription>(path);
  const [now] = useState(() => Date.now());
  const isCurrent = (row: AdminSubscription) => Date.parse(row.startsAt) <= now && Date.parse(row.endsAt) > now;

  return (
    <AdminLayout title={t("admin.nav.subscriptions")} description={t("admin.subscriptions.description")}>
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3">
        <FormField
          as="select"
          label={t("admin.status")}
          value={active}
          options={[
            { value: "", label: t("admin.all") },
            { value: "true", label: t("admin.subscriptions.activeNow") },
            { value: "false", label: t("admin.subscriptions.notActive") },
          ]}
          onChange={(event) => {
            setActive(event.target.value);
            setPage(1);
          }}
        />
      </div>
      <AdminTable
        caption={t("admin.nav.subscriptions")}
        columns={[
          { key: "merchant", header: t("admin.merchant"), render: (row) => <span className="font-bold">{row.merchantName}</span> },
          { key: "plan", header: t("admin.subscriptions.plan"), render: (row) => t(`plans.names.${row.planKey}`, { defaultValue: row.planKey }) },
          { key: "priceUsd", header: t("admin.subscriptions.priceUsd"), hideOnMobile: true, render: (row) => formatMoney(row.priceUsd, i18n.language, "USD") },
          { key: "amountEgp", header: t("admin.subscriptions.amountEgp"), render: (row) => formatMoney(row.amountEgp, i18n.language) },
          { key: "startsAt", header: t("admin.subscriptions.startsAt"), hideOnMobile: true, render: (row) => formatDateTime(row.startsAt, i18n.language) },
          { key: "endsAt", header: t("admin.subscriptions.endsAt"), render: (row) => formatDateTime(row.endsAt, i18n.language) },
          {
            key: "state",
            header: t("admin.status"),
            render: (row) => (
              <Badge tone={isCurrent(row) ? "success" : "neutral"}>
                {isCurrent(row) ? t("admin.subscriptions.activeNow") : t("admin.subscriptions.notActive")}
              </Badge>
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
    </AdminLayout>
  );
}
