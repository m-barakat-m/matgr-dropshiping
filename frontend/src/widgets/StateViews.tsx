"use client";

import { useTranslation } from "react-i18next";
import { Button } from "./Button";

const box = "flex flex-col items-center gap-3 rounded-lg border border-line p-8 text-center";

export function LoadingState() {
  const { t } = useTranslation();
  return (
    <div role="status" className={box}>
      {t("common.loading")}
    </div>
  );
}

export function EmptyState() {
  const { t } = useTranslation();
  return <div className={`${box} text-muted`}>{t("state.emptyTitle")}</div>;
}

export function ErrorState({ onRetry, messageKey = "state.errorTitle" }: { onRetry: () => void; messageKey?: string }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className={box}>
      <p className="text-danger">{t(messageKey)}</p>
      <Button variant="secondary" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  );
}
