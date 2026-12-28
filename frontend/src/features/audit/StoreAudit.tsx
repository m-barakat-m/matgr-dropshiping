"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { AuditTable } from "./AuditTable";
import { getStoreAudit } from "./model";
import { auditEntries } from "./sample";

function AuditContent() {
  const { t } = useTranslation();
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId, getStoreAudit, auditEntries);
  const unavailable = failure instanceof ApiError && failure.code === "NOT_FOUND";

  return (
    <div className="flex flex-col gap-4 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.audit") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.audit")}</h1>
        {!storeId && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <p className="text-muted">{t("audit.intro")}</p>
      {unavailable ? (
        <p role="status" className="rounded-lg border border-line bg-surface p-4">{t("audit.unavailable")}</p>
      ) : failure ? <ErrorState onRetry={reload} /> : !data ? <LoadingState /> : <AuditTable rows={data} />}
    </div>
  );
}

export function StoreAudit() {
  return (
    <DashboardLayout storeName={store.name} requires="audit:read">
      <AuditContent />
    </DashboardLayout>
  );
}
