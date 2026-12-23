export type Direction = "rtl" | "ltr";

export interface Translation {
  _meta: { name: string; dir: Direction };
  [section: string]: unknown;
}

export interface Locale {
  code: string;
  name: string;
  dir: Direction;
  translation: Translation;
}

export const DEFAULT_LOCALE = "ar";
export const LOCALE_COOKIE = "locale";
