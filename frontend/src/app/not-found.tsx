"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <main className="flex flex-col items-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-bold">{t("errors.NOT_FOUND")}</h1>
      <Link href="/" className="underline">{t("common.home")}</Link>
    </main>
  );
}
