"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/widgets/Icon";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto grid max-w-5xl items-center gap-8 p-4 lg:min-h-[80dvh] lg:grid-cols-2">
      <section className="hidden h-full flex-col justify-center gap-6 rounded-lg bg-primary p-10 text-on-primary lg:flex">
        <p className="text-3xl font-bold">{t("app.name")}</p>
        <p className="text-lg">{t("auth.pitch")}</p>
        <ul className="flex flex-col gap-3">
          {(["box", "bag", "chart"] as const).map((icon) => (
            <li key={icon} className="flex items-center gap-3">
              <Icon name={icon} />
              {t(`auth.features.${icon}`)}
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-lg border border-line bg-surface p-6 shadow-md sm:p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        {children}
      </section>
    </main>
  );
}
