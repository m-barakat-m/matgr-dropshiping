"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto grid max-w-5xl items-center gap-8 p-4 lg:min-h-[80dvh] lg:grid-cols-2">
      <section className="hidden rounded-lg bg-primary p-8 text-on-primary lg:block">
        <p className="text-3xl font-bold">{t("app.name")}</p>
        <p className="mt-4 text-lg">{t("auth.pitch")}</p>
      </section>
      <section className="mx-auto flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        {children}
      </section>
    </main>
  );
}
