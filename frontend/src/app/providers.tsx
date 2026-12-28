"use client";

import { useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { createI18n } from "@/i18n/create";
import type { Locale } from "@/i18n/types";
import type { Mode } from "@/theme/mode";
import { Preferences } from "@/widgets/Preferences";
import { PreferencesProvider, type Language } from "@/widgets/preferences-context";
import { ToastProvider } from "@/widgets/Toast";

interface Props {
  locale: Locale;
  languages: Language[];
  initialMode: Mode;
  children: ReactNode;
}

export function Providers({ locale, languages, initialMode, children }: Props) {
  const [i18n] = useState(() => createI18n(locale.code, locale.translation));

  return (
    <I18nextProvider i18n={i18n}>
      <ToastProvider>
        <PreferencesProvider languages={languages} initialMode={initialMode}>
          <Preferences />
          {children}
        </PreferencesProvider>
      </ToastProvider>
    </I18nextProvider>
  );
}
