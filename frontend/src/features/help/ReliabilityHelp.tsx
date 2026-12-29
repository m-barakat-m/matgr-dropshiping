"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { DOTS, thresholds, tiers, weights, type ReliabilityLevel } from "@/features/orders/reliability";
import { ReliabilityDots } from "@/features/orders/ReliabilityDots";
import { Breadcrumbs } from "@/widgets/Breadcrumbs";

const levels: ReliabilityLevel[] = ["good", "medium", "risk", "new"];
const card = "flex flex-col gap-3 rounded-lg border border-line p-4";

function HelpContent() {
  const { t } = useTranslation();
  const values = {
    received: weights.received * 100,
    confirmed: weights.confirmed * 100,
    good: thresholds.good,
    medium: thresholds.medium,
  };
  const range = (index: number) => {
    const from = tiers[index] ?? 0;
    const next = tiers[index + 1];
    return next ? t("help.reliability.range", { from, to: next - 1 }) : t("help.reliability.rangeOpen", { from });
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 p-4 pt-0">
      <Breadcrumbs items={[{ label: t("nav.orders"), href: "/dashboard/orders" }, { label: t("help.reliability.title") }]} />
      <h1 className="text-2xl font-bold">{t("help.reliability.title")}</h1>
      <p>{t("help.reliability.intro")}</p>

      <section aria-labelledby="dots-count" className={card}>
        <h2 id="dots-count" className="text-xl font-bold">{t("help.reliability.countTitle")}</h2>
        <p>{t("help.reliability.countText")}</p>
        <ul className="flex flex-col gap-2">
          {Array.from({ length: DOTS }, (_, index) => (
            <li key={index} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-b-0">
              <ReliabilityDots level="good" filled={index + 1} label={t("help.reliability.filled", { number: index + 1 })} />
              <span>{range(index)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dots-color" className={card}>
        <h2 id="dots-color" className="text-xl font-bold">{t("help.reliability.colorTitle")}</h2>
        <p>{t("help.reliability.formula", values)}</p>
        <ul className="flex flex-col gap-3">
          {levels.map((level) => (
            <li key={level} className="flex flex-col gap-1">
              <span className="flex items-center gap-3">
                <ReliabilityDots level={level} filled={level === "new" ? 0 : 3} label={t(`reliability.level.${level}`)} />
                <strong>{t(`reliability.level.${level}`)}</strong>
              </span>
              <span className="text-muted">{t(`help.reliability.advice.${level}`, values)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dots-terms" className={card}>
        <h2 id="dots-terms" className="text-xl font-bold">{t("help.reliability.termsTitle")}</h2>
        <dl className="flex flex-col gap-2">
          {(["confirmed", "unconfirmed", "received", "refused"] as const).map((term) => (
            <div key={term}>
              <dt className="font-bold">{t(`help.reliability.terms.${term}.name`)}</dt>
              <dd className="text-muted">{t(`help.reliability.terms.${term}.text`)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">{t("reliability.help")}</p>
      </section>
    </div>
  );
}

export function ReliabilityHelp() {
  return (
    <DashboardLayout storeName={store.name} requires="orders:read">
      <HelpContent />
    </DashboardLayout>
  );
}
