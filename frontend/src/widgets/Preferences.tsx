"use client";

import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";
import { LanguageSelect } from "./LanguageSelect";
import { usePreferences } from "./preferences-context";

export type { Language } from "./preferences-context";

/** شريط اللغة والوضع للصفحات العامة */
export function Preferences() {
  const { t } = useTranslation();
  const { mode, toggleMode } = usePreferences();
  // لوحة التاجر والمتجر والأدمن يعرضونها داخل شريطهم، عدا شاشة دخول الأدمن
  const pathname = usePathname();
  if (
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/store/") ||
    (pathname?.startsWith("/admin") && pathname !== "/admin/login")
  ) return null;

  return (
    <header className="flex flex-wrap items-center justify-end gap-2 border-b border-line p-4 print:hidden">
      <LanguageSelect />
      <Button variant="secondary" onClick={toggleMode}>
        {t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
      </Button>
    </header>
  );
}
