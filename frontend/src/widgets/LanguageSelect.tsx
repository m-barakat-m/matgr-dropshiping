"use client";

import { useTranslation } from "react-i18next";
import { usePreferences } from "./preferences-context";

export function LanguageSelect({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { languages, language, changeLanguage } = usePreferences();

  return (
    <select aria-label={t("preferences.language")} value={language} onChange={(event) => changeLanguage(event.target.value)}
      className={`min-h-11 rounded-md border border-input bg-bg px-3 ${className}`}>
      {languages.map((item) => (
        <option key={item.code} value={item.code}>
          {item.name}
        </option>
      ))}
    </select>
  );
}
