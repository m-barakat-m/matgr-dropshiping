"use client";

import { AuditTable } from "@/features/audit/AuditTable";
import { auditEntries } from "@/features/audit/sample";
import { AdminLayout } from "./AdminLayout";

export function Audit() {
  return (
    <AdminLayout title="audit">
      <AuditTable rows={auditEntries} />
    </AdminLayout>
  );
}
