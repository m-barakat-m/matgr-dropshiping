/** خطوط مستضافة مع المشروع (رخصة OFL). لا خط حر من التاجر */
export const arabicFonts = [
  "Cairo", "Tajawal", "Almarai", "IBM Plex Sans Arabic", "Noto Sans Arabic",
  "Noto Kufi Arabic", "Changa", "El Messiri", "Readex Pro", "Alexandria",
] as const;

export const englishFonts = [
  "Inter", "Poppins", "Montserrat", "Roboto", "Open Sans",
  "Lato", "Playfair Display", "DM Sans", "Nunito Sans", "Work Sans",
] as const;

export type ArabicFont = (typeof arabicFonts)[number];
export type EnglishFont = (typeof englishFonts)[number];

/** المتجر يختار خطاً واحداً من العشرين */
export const storeFonts = [...arabicFonts, ...englishFonts] as const;
export type StoreFont = (typeof storeFonts)[number];
