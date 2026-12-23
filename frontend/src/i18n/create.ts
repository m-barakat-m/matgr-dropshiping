import { createInstance, type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LOCALE, type Translation } from "./types";

export function createI18n(code: string, translation: Translation): i18n {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    lng: code,
    fallbackLng: DEFAULT_LOCALE,
    resources: { [code]: { translation } },
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}
