"use client";

import { useTranslation } from "react-i18next";
import type { Step } from "./api";
import { isFilled } from "./model";

const dots: Record<Step["state"], string> = {
  done: "border-primary bg-primary text-on-primary",
  current: "border-primary bg-bg text-primary shadow-[0_0_14px_var(--color-primary)]",
  upcoming: "border-line bg-bg text-muted",
};

/** خط سير طولي، والجزء المضيء يمتد حتى الحالة الحالية */
export function Timeline({ steps, date }: { steps: Step[]; date: Intl.DateTimeFormat }) {
  const { t } = useTranslation();

  return (
    <ol aria-label={t("tracking.timeline")} className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.status} aria-current={step.state === "current" ? "step" : undefined} className="relative flex gap-4 pb-8 last:pb-0">
          {index < steps.length - 1 && (
            <span aria-hidden="true" className="absolute start-[0.875rem] top-8 bottom-0 w-1 rounded-full bg-line">
              {isFilled(steps, index) && (
                <span style={{ animationDelay: `${index * 0.25}s` }}
                  className="block size-full origin-top rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)] motion-safe:animate-[grow-line_0.25s_linear_backwards]" />
              )}
            </span>
          )}
          <span aria-hidden="true" className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 ${dots[step.state]}`}>
            {step.state === "done" && "✓"}
            {step.state === "current" && <span className="size-3 rounded-full bg-primary motion-safe:animate-pulse" />}
          </span>
          <span className="flex flex-col">
            <span className={step.state === "upcoming" ? "text-muted" : "font-bold"}>{t(`orders.status.${step.status}`)}</span>
            <span className="sr-only">{t(`tracking.state.${step.state}`)}</span>
            {step.at && <time dateTime={step.at} className="text-sm text-muted">{date.format(new Date(step.at))}</time>}
          </span>
        </li>
      ))}
    </ol>
  );
}
