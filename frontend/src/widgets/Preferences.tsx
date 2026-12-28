"use client";

import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";
import { LanguageSelect } from "./LanguageSelect";
import { usePreferences } from "./preferences-context";

export type { Language } from "./preferences-context";

/** شريط اللغة والوضع للصفحات العامة. لوحة التاجر تعرضهما في قائمة الحساب */
export function Preferences() {
  const { t } = useTranslation();
  const { mode, toggleMode } = usePreferences();
  if (usePathname()?.startsWith("/dashboard")) return null;

  return (
    <header className="flex flex-wrap items-center justify-end gap-2 border-b border-line p-4 print:hidden">
      <LanguageSelect />
      <Button variant="secondary" onClick={toggleMode}>
        {t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
      </Button>
    </header>
  );
}
