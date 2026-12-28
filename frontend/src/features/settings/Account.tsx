"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { API_URL } from "@/lib/api";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import type { Language } from "@/widgets/Preferences";
import { AccountSettings } from "./AccountSettings";

export function Account({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  return (
    <DashboardLayout storeName={store.name}>
      <div className="mx-auto flex max-w-xl flex-col gap-6 p-4 pt-0">
        <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.account") }]} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t("nav.account")}</h1>
          {!API_URL && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
        </div>
        <AccountSettings languages={languages} />
      </div>
    </DashboardLayout>
  );
}
