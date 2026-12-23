"use client";

import { useTranslation } from "react-i18next";

interface Props {
  label: string;
  value: string;
  /** نسبة التغير عن الفترة السابقة، مثل 0.12 */
  trend?: number;
}

export function StatCard({ label, value, trend }: Props) {
  const { t, i18n } = useTranslation();
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent", signDisplay: "always" });
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {trend !== undefined && (
        <p className={`text-sm ${trend < 0 ? "text-danger" : "text-success"}`}>
          {t("stats.trend", { value: percent.format(trend) })}
        </p>
      )}
    </div>
  );
}
