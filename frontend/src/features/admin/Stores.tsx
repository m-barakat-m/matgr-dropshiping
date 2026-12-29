"use client";

import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { DataTable } from "@/widgets/DataTable";
import { AdminLayout } from "./AdminLayout";
import { stores } from "./sample";

export function Stores() {
  const { t } = useTranslation();

  return (
    <AdminLayout title="stores">
      <DataTable
        caption={t("admin.stores")}
        columns={[
          { key: "name", header: t("admin.store"), value: (row) => row.name },
          { key: "subdomain", header: t("admin.subdomain"), value: (row) => row.subdomain, render: (row) => <span dir="ltr">{row.subdomain}</span> },
          { key: "merchant", header: t("admin.merchant"), value: (row) => row.merchant },
          {
            key: "status", header: t("admin.status"), value: (row) => t(`admin.${row.status}`),
            render: (row) => <Badge tone={row.status === "active" ? "success" : "danger"}>{t(`admin.${row.status}`)}</Badge>,
          },
        ]}
        rows={[...stores]}
        rowKey={(row) => row.id}
      />
    </AdminLayout>
  );
}
