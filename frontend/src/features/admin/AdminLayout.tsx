"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/widgets/Badge";
import { CONTENT_ID, SkipLink } from "@/widgets/SkipLink";

const sections = ["merchants", "stores", "topups", "pricing", "audit"] as const;

/** لا توجد هوية أدمن بعد، فالصفحات تعرض بيانات تجريبية فقط والتحقق الفعلي في الخادم */
export function AdminLayout({ title, children }: { title: (typeof sections)[number]; children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <SkipLink />
      <nav aria-label={t("admin.title")}>
        <ul className="flex flex-wrap gap-2">
          {sections.map((section) => {
            const href = `/admin/${section}`;
            const active = pathname === href;
            return (
              <li key={section}>
                <Link href={href} aria-current={active ? "page" : undefined}
                  className={`block rounded-md px-3 py-2 ${active ? "bg-primary text-on-primary" : ""}`}>
                  {t(`admin.${section}`)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <main id={CONTENT_ID} tabIndex={-1} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{t(`admin.${title}`)}</h1>
          <Badge tone="warning">{t("dashboard.sample")}</Badge>
        </div>
        {children}
      </main>
    </div>
  );
}
