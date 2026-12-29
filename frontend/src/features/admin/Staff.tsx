"use client";

import { useTranslation } from "react-i18next";
import { AdminLayout } from "./AdminLayout";

/** قسم الموظفين ينتظر واجهات الخادم من تامر: قائمة موظفي المنصة وأدوارهم */
export function Staff() {
  const { t } = useTranslation();
  return (
    <AdminLayout title={t("admin.nav.staff")} description={t("admin.staff.description")}>
      <section className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-5">
        <h2 className="text-lg font-bold">{t("admin.staff.pendingTitle")}</h2>
        <p className="text-muted">{t("admin.staff.pendingBody")}</p>
        <ul className="list-inside list-disc text-sm text-muted">
          <li>{t("admin.staff.pendingItem1")}</li>
          <li>{t("admin.staff.pendingItem2")}</li>
          <li>{t("admin.staff.pendingItem3")}</li>
        </ul>
      </section>
    </AdminLayout>
  );
}
