"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("common.breadcrumbs")}>
      <ol className="flex flex-wrap gap-2 text-sm text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex gap-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
