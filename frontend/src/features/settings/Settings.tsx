"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout, usePermissions, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { can } from "@/features/session/permissions";
import { Badge } from "@/widgets/Badge";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";
import type { Language } from "@/widgets/Preferences";
import { AccountSettings } from "./AccountSettings";
import { StoreSettings } from "./StoreSettings";

function SettingsContent({ languages }: { languages: Language[] }) {
  const { t } = useTranslation();
  const preview = !useStoreId();
  const storeVisible = can(usePermissions(), "settings:read");

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.overview"), href: "/dashboard" }, { label: t("nav.settings") }]} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t("nav.settings")}</h1>
        {preview && <Badge tone="warning">{t("dashboard.sample")}</Badge>}
      </div>
      {storeVisible && <StoreSettings languages={languages} />}
      <AccountSettings languages={languages} />
    </div>
  );
}

export function Settings({ languages }: { languages: Language[] }) {
  return (
    <DashboardLayout storeName={store.name}>
      <SettingsContent languages={languages} />
    </DashboardLayout>
  );
}
