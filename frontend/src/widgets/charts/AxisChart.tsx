"use client";

import { useTranslation } from "react-i18next";
import { niceTicks } from "./scale";

export interface Point {
  label: string;
  value: number;
}

interface Props {
  title: string;
  kind: "bar" | "line";
  points: Point[];
  format: (value: number) => string;
  /** اسم المحور الأفقي */
  axis: string;
}

/** رسم بمحورين وخطوط شبكة، مع تلميح لكل عمود. الجدول البديل عند المستدعي */
export function AxisChart({ title, kind, points, format, axis }: Props) {
  const { t, i18n } = useTranslation();
  const compact = new Intl.NumberFormat(`${i18n.language}-u-nu-latn`, { notation: "compact" });
  const ticks = niceTicks(Math.max(0, ...points.map((point) => point.value)));
  const top = ticks[ticks.length - 1] ?? 1;
  const percent = (value: number) => (value / top) * 100;
  // حتى 8 عناوين على المحور الأفقي، وأقل على الموبايل
  const every = Math.max(1, Math.ceil(points.length / 7));
  const path = points
    .map((point, i) => `${i ? "L" : "M"}${((i + 0.5) / points.length) * 100} ${100 - percent(point.value)}`)
    .join(" ");

  return (
    <figure className="flex flex-col gap-2" role="group" aria-label={title}>
      <figcaption className="flex items-center gap-2 text-sm font-bold">
        <span aria-hidden className={`bg-primary ${kind === "bar" ? "size-3 rounded-xs" : "h-0.5 w-4"}`} />
        {title}
      </figcaption>
      <div className="flex gap-2">
        <div aria-hidden className="relative h-44 w-12 shrink-0 text-xs text-muted">
          {ticks.map((tick) => (
            <span key={tick} className="absolute end-0 translate-y-1/2" style={{ bottom: `${percent(tick)}%` }}>
              {compact.format(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-44 min-w-0 flex-1 border-s border-b border-input">
          {ticks.slice(1).map((tick) => (
            <span key={tick} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ bottom: `${percent(tick)}%` }} />
          ))}
          {kind === "line" && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden
              className="absolute inset-0 h-full w-full overflow-visible text-primary rtl:-scale-x-100">
              <path d={path} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          <ul className="absolute inset-0 flex">
            {points.map((point, index) => (
              <li key={index} className="group relative h-full min-w-0 flex-1 hover:bg-surface/60">
                {kind === "bar" ? (
                  <span aria-hidden className="absolute inset-x-px bottom-0 mx-auto max-w-10 rounded-t-sm bg-primary"
                    style={{ height: `${percent(point.value)}%` }} />
                ) : (
                  <span aria-hidden className="absolute inset-x-0 mx-auto size-2 translate-y-1/2 rounded-full bg-primary ring-2 ring-bg"
                    style={{ bottom: `${percent(point.value)}%` }} />
                )}
                {/* يُزاح التلميح نحو الداخل عند طرفي الرسم */}
                <span className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-md border border-line bg-bg px-2 py-1 text-xs shadow-md group-hover:block ${
                  index < points.length / 3 ? "start-0" : index >= (points.length * 2) / 3 ? "end-0" : "start-1/2 -translate-x-1/2 rtl:translate-x-1/2"}`}>
                  <span className="block text-muted">{point.label}</span>
                  <strong>{format(point.value)}</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div aria-hidden className="ms-14 flex text-xs text-muted">
        {points.map((point, index) => (
          <span key={index} className="flex min-w-0 flex-1 justify-center">
            <span className={`whitespace-nowrap ${index % every ? "invisible" : ""} ${index % (every * 2) ? "max-sm:invisible" : ""}`}>
              {point.label}
            </span>
          </span>
        ))}
      </div>
      <p aria-hidden className="text-center text-xs text-muted">{axis}</p>
      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer content-center text-primary">{t("charts.table")}</summary>
        <div className="max-h-64 overflow-auto rounded-md border border-line">
          <table className="w-full">
            <thead className="bg-surface">
              <tr><th scope="col" className="p-2 text-start">{axis}</th><th scope="col" className="p-2 text-start">{title}</th></tr>
            </thead>
            <tbody>
              {points.map((point, index) => (
                <tr key={index} className="border-t border-line">
                  <th scope="row" className="p-2 text-start font-normal">{point.label}</th>
                  <td className="p-2">{format(point.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
