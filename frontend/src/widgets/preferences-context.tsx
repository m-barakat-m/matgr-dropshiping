"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { savePreference } from "@/hooks/cookie";
import { LOCALE_COOKIE } from "@/i18n/types";
import { MODE_COOKIE, type Mode } from "@/theme/mode";

export interface Language {
  code: string;
  name: string;
}

interface Preferences {
  languages: Language[];
  language: string;
  mode: Mode;
  changeLanguage: (code: string) => void;
  toggleMode: () => void;
}

const PreferencesContext = createContext<Preferences | undefined>(undefined);

export function usePreferences(): Preferences {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("PreferencesProvider is missing");
  return value;
}

export function PreferencesProvider({ languages, initialMode, children }: { languages: Language[]; initialMode: Mode; children: ReactNode }) {
  const { i18n } = useTranslation();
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
    <PreferencesContext.Provider value={{ languages, language: i18n.language, mode, changeLanguage, toggleMode }}>
      {children}
    </PreferencesContext.Provider>
  );
}
