"use client";

import { useTranslation } from "react-i18next";
import type { TickerConfig } from "@/features/theme-config/model";
import { localized } from "./model";

const speeds: Record<TickerConfig["speed"], string> = {
  slow: "42s",
  normal: "28s",
  fast: "18s",
};

export function TickerBar({ ticker }: { ticker?: TickerConfig }) {
  const { i18n } = useTranslation();
  if (!ticker?.enabled) return null;
  const items = ticker.items
    .map((item) => localized(item, i18n.language).trim())
    .filter(Boolean);
  if (items.length === 0) return null;

  const isRtl = i18n.language === "ar";
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      role="region"
      aria-label={isRtl ? "شريط الأخبار" : "Announcement bar"}
      data-store="ticker"
      className="relative overflow-hidden border-b"
    >
      <div
        className="flex h-8 w-max items-center whitespace-nowrap text-[11px] font-semibold tracking-wide sm:text-xs hover:[animation-play-state:paused]"
        style={{
          animation: `${isRtl ? "ticker-scroll-rtl" : "ticker-scroll-ltr"} ${speeds[ticker.speed]} linear infinite`,
        }}
      >
        {repeated.map((label, index) => (
          <span key={`${index}-${label}`} className="inline-flex items-center gap-4 px-5">
            <span>{label}</span>
            <span aria-hidden className="text-[10px] opacity-60">|</span>
          </span>
        ))}
      </div>
      <style>{`
        @keyframes ticker-scroll-ltr {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes ticker-scroll-rtl {
          0% { transform: translateX(0); }
          100% { transform: translateX(50%); }
        }
      `}</style>
    </div>
  );
}
