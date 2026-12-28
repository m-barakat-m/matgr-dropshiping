"use client";

import { useTranslation } from "react-i18next";

/** توزيع بأشرطة أفقية، وكل قيمة مكتوبة بجانب اسمها */
export function BarList({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  const { i18n } = useTranslation();
  const locale = `${i18n.language}-u-nu-latn`;
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const max = Math.max(1, ...items.map((item) => item.value));
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h2 className="font-bold">{title}</h2>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.label} className="flex flex-col gap-1">
            <span className="flex justify-between gap-3 text-sm">
              <span>{item.label}</span>
              <span className="text-muted">
                {number.format(item.value)} | {percent.format(total ? item.value / total : 0)}
              </span>
            </span>
            <span aria-hidden className="h-2 rounded-full bg-surface">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${(item.value / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
