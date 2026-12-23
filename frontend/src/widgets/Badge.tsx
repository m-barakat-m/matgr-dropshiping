import type { ReactNode } from "react";

const tones = {
  neutral: "border-input",
  success: "border-success text-success",
  warning: "border-warning text-warning",
  danger: "border-danger text-danger",
};

export type BadgeTone = keyof typeof tones;

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full border px-3 text-sm ${tones[tone]}`}>{children}</span>;
}
