"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import type { Language } from "@/widgets/Preferences";
import { StoreSettings } from "./StoreSettings";

function StoreContent({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  const preview = !useStoreId();

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.storeSettings") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.storeSettings")}</h1>
        {preview && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      <StoreSettings languages={languages} />
    </div>
  );
}

export function Settings({ languages }: { languages: Language[] }) {
  return (
    <DashboardLayout storeName={store.name} requires="settings:read">
      <StoreContent languages={languages} />
    </DashboardLayout>
  );
}
