import { cssVars, fonts, contrast, type Mode, type Theme } from "@/features/themes/model";

export const socialKeys = ["facebook", "instagram", "tiktok"] as const;
export const textKeys = ["name", "announcement", "about", "phone", "whatsapp", "email", "address"] as const;

/** هوية المتجر كما يخصصها التاجر وأعضاؤه. كل الحقول اختيارية */
export type StoreProfile = Partial<Record<(typeof textKeys)[number] | (typeof socialKeys)[number], string>> & {
  themeId?: string;
  font?: (typeof fonts)[number];
  primary?: Partial<Record<Mode, string>>;
  logo?: string;
  countryId?: string;
};

const color = /^#[0-9a-f]{6}$/i;
/** رابط https فقط، فلا تمر روابط javascript */
export const isWebLink = (value: string) => /^https:\/\/[^\s"'<>]+$/.test(value);
/** صورة نقطية مضمنة أو رابط https، ولا SVG */
export const isLogo = (value: string) => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) || isWebLink(value);

/** المصدر غير موثوق (تخزين المتصفح أو الشبكة)، فيُقبل ما يطابق الشكل فقط */
export function parseProfile(data: unknown): StoreProfile {
  if (typeof data !== "object" || data === null) return {};
  const source = data as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim().slice(0, 500) : undefined);
  const profile: StoreProfile = {};
  for (const key of textKeys) if (text(source[key])) profile[key] = text(source[key]);
  for (const key of socialKeys) {
    const value = source[key];
    if (typeof value === "string" && isWebLink(value)) profile[key] = value;
  }
  if (text(source.themeId)) profile.themeId = text(source.themeId);
  if (text(source.countryId)) profile.countryId = text(source.countryId);
  profile.font = fonts.find((font) => font === source.font);
  if (typeof source.logo === "string" && isLogo(source.logo)) profile.logo = source.logo;
  const primary = (source.primary ?? {}) as Record<string, unknown>;
  for (const mode of ["light", "dark"] as const) {
    const value = primary[mode];
    if (typeof value === "string" && color.test(value)) profile.primary = { ...profile.primary, [mode]: value };
  }
  return profile;
}

/** لون النص فوق اللون الأساسي: الأوضح تبايناً */
export const onColor = (background: string) =>
  contrast(background, "#ffffff") >= contrast(background, "#0f172a") ? "#ffffff" : "#0f172a";

export function themeTokens(theme: Theme, profile: StoreProfile, mode: Mode) {
  const primary = profile.primary?.[mode];
  return primary ? { ...theme.tokens[mode], primary, "on-primary": onColor(primary) } : theme.tokens[mode];
}

export function themeCss(theme: Theme, profile: StoreProfile) {
  const block = (selector: string, mode: Mode) =>
    `${selector}{${Object.entries(cssVars(themeTokens(theme, profile, mode))).map(([name, value]) => `${name}:${value}`).join(";")}}`;
  return block(".store-theme", "light") + block(':root[data-theme="dark"] .store-theme', "dark");
}

export const whatsappLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;
