"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { savePreference } from "@/hooks/cookie";
import { LOCALE_COOKIE } from "@/i18n/types";
import { MODE_COOKIE, type Mode } from "@/theme/mode";
import { Button } from "./Button";

export interface Language {
  code: string;
  name: string;
}

export function Preferences({ languages, initialMode }: { languages: Language[]; initialMode: Mode }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);

  function changeLanguage(code: string) {
    savePreference(LOCALE_COOKIE, code);
    router.refresh();
  }

  function toggleMode() {
    const next: Mode = mode === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    savePreference(MODE_COOKIE, next);
    setMode(next);
  }

  return (
    <header className="flex flex-wrap items-center justify-end gap-2 border-b border-line p-4 print:hidden">
      <select
        aria-label={t("preferences.language")}
        className="min-h-11 rounded-md border border-input bg-bg px-3"
        value={i18n.language}
        onChange={(event) => changeLanguage(event.target.value)}
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code}>
            {language.name}
          </option>
        ))}
      </select>
      <Button variant="secondary" onClick={toggleMode}>
        {t(mode === "dark" ? "preferences.lightMode" : "preferences.darkMode")}
      </Button>
    </header>
  );
}
