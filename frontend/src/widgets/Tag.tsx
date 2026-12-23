"use client";

import { useTranslation } from "react-i18next";

export function Tag({ label, onRemove }: { label: string; onRemove: () => void }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-surface ps-3">
      {label}
      <button type="button" className="min-h-11 min-w-11" aria-label={t("common.remove", { label })} onClick={onRemove}>
        ×
      </button>
    </span>
  );
}
