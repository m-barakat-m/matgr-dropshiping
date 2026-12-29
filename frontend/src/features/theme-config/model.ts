/**
 * إعداد قالب المتجر، الإصدار 2. الخادم يجب أن يطبق التحقق نفسه (REQUIREMENTS.md البند 10):
 * ألوان hex، وقيم من قوائم مغلقة، ونصوص محدودة الطول، بلا HTML أو CSS حر.
 */
import { contrast } from "@/features/themes/model";
import { arabicFonts, englishFonts, type ArabicFont, type EnglishFont } from "./fonts";

export const themeIds = ["theme-1", "theme-2", "atelier", "volt", "bloom"] as const;
export type ThemeId = (typeof themeIds)[number];

export const modes = ["light", "dark"] as const;
export type Mode = (typeof modes)[number];

export const colorKeys = [
  "background", "text", "mutedText", "primary", "onPrimary", "border",
  "navbarBg", "navbarText", "buttonBg", "buttonText", "cartBg", "cartText",
  "cardBg", "productCardBg", "tabsBg", "footerBg", "footerText",
] as const;
export type ColorKey = (typeof colorKeys)[number];
export type Palette = Record<ColorKey, string>;

export const typeRoles = ["heading", "description", "button", "productText"] as const;
export type TypeRole = (typeof typeRoles)[number];
export const sizes = ["sm", "md", "lg", "xl"] as const;
export type Size = (typeof sizes)[number];
export const sizeScale: Record<Size, number> = { sm: 0.875, md: 1, lg: 1.15, xl: 1.3 };

export const sectionTypes = ["hero", "banner", "topProducts", "latestProducts"] as const;
export type SectionType = (typeof sectionTypes)[number];
export interface Section {
  type: SectionType;
  enabled: boolean;
}

export const navbarStyles = ["classic", "centered", "pill"] as const;
export const heroStyles = ["center", "split", "editorial"] as const;
export const cardStyles = ["bordered", "elevated", "minimal"] as const;
export const imageRatios = ["square", "portrait", "landscape"] as const;
export const columnChoices = [2, 3, 4] as const;
export const countChoices = [4, 8, 12] as const;
export const corners = ["none", "soft", "round"] as const;

export interface ProductCards {
  style: (typeof cardStyles)[number];
  ratio: (typeof imageRatios)[number];
  columns: (typeof columnChoices)[number];
  count: (typeof countChoices)[number];
}

/** نص بلغتي المتجر، والفارغ يعني النص الافتراضي المترجم */
export type Localized = Record<"ar" | "en", string>;

export interface ThemeConfig {
  version: 2;
  themeId: ThemeId;
  colors: Record<Mode, Palette>;
  /** خطان يختارهما المتجر من العشرين: عربي وإنجليزي. الأحجام وحدها تختلف بين العناصر */
  fonts: { ar: ArabicFont; en: EnglishFont };
  sizes: Record<TypeRole, Size>;
  corners: (typeof corners)[number];
  sections: Section[];
  navbar: { style: (typeof navbarStyles)[number]; sticky: boolean };
  hero: { style: (typeof heroStyles)[number]; title: Localized; text: Localized };
  topProducts: ProductCards;
  latestProducts: ProductCards;
  banner: { title: Localized; text: Localized; image: string };
  logo: string;
  footer: {
    about: Localized;
    address: Localized;
    phone: string;
    whatsapp: string;
    email: string;
    facebook: string;
    instagram: string;
    tiktok: string;
  };
}

export const TEXT_LIMIT = 300;
export const IMAGE_LIMIT = 600_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const record = (value: unknown) => (isRecord(value) ? value : {});
const oneOf = <T>(allowed: readonly T[], value: unknown, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;
const text = (value: unknown, fallback: string, limit = TEXT_LIMIT) =>
  typeof value === "string" ? value.replace(/[<>]/g, "").slice(0, limit) : fallback;
const color = (value: unknown, fallback: string) =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : fallback;
const localized = (value: unknown, fallback: Localized): Localized => {
  const source = record(value);
  return { ar: text(source.ar, fallback.ar), en: text(source.en, fallback.en) };
};

export const isImage = (value: string) =>
  value.length <= IMAGE_LIMIT && (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) || /^https:\/\/[^\s"'<>]+$/.test(value));
/** رابط https فقط، فلا javascript: ولا روابط نسبية */
export const isLink = (value: string) => /^https:\/\/[^\s"'<>]+$/.test(value);
const image = (value: unknown) => (typeof value === "string" && isImage(value) ? value : "");

function cards(value: unknown, fallback: ProductCards): ProductCards {
  const source = record(value);
  return {
    style: oneOf(cardStyles, source.style, fallback.style),
    ratio: oneOf(imageRatios, source.ratio, fallback.ratio),
    columns: oneOf(columnChoices, source.columns, fallback.columns),
    count: oneOf(countChoices, source.count, fallback.count),
  };
}

function sections(value: unknown, fallback: Section[]): Section[] {
  if (!Array.isArray(value)) return fallback;
  const seen = new Map<SectionType, boolean>();
  for (const item of value) {
    const { type, enabled } = record(item);
    if (sectionTypes.includes(type as SectionType) && !seen.has(type as SectionType)) {
      seen.set(type as SectionType, enabled === true);
    }
  }
  for (const item of fallback) if (!seen.has(item.type)) seen.set(item.type, item.enabled);
  return [...seen].map(([type, enabled]) => ({ type, enabled }));
}

/** يقبل أي قيمة غير موثوقة، ويأخذ من القالب الأساسي ما لا يصح منها */
export function parseConfig(input: unknown, base: ThemeConfig): ThemeConfig {
  const source = record(input);
  const palette = (mode: Mode) => {
    const values = record(record(source.colors)[mode]);
    return Object.fromEntries(colorKeys.map((key) => [key, color(values[key], base.colors[mode][key])])) as Palette;
  };
  const chosen = record(source.sizes);
  const size = (role: TypeRole) => oneOf(sizes, chosen[role], base.sizes[role]);
  const navbar = record(source.navbar);
  const hero = record(source.hero);
  const banner = record(source.banner);
  const footer = record(source.footer);
  return {
    version: 2,
    themeId: base.themeId,
    colors: { light: palette("light"), dark: palette("dark") },
    fonts: {
      ar: oneOf(arabicFonts, record(source.fonts).ar, base.fonts.ar),
      en: oneOf(englishFonts, record(source.fonts).en, base.fonts.en),
    },
    sizes: { heading: size("heading"), description: size("description"), button: size("button"), productText: size("productText") },
    corners: oneOf(corners, source.corners, base.corners),
    sections: sections(source.sections, base.sections),
    navbar: {
      style: oneOf(navbarStyles, navbar.style, base.navbar.style),
      sticky: typeof navbar.sticky === "boolean" ? navbar.sticky : base.navbar.sticky,
    },
    hero: { style: oneOf(heroStyles, hero.style, base.hero.style), title: localized(hero.title, base.hero.title), text: localized(hero.text, base.hero.text) },
    topProducts: cards(source.topProducts, base.topProducts),
    latestProducts: cards(source.latestProducts, base.latestProducts),
    banner: { title: localized(banner.title, base.banner.title), text: localized(banner.text, base.banner.text), image: image(banner.image) },
    logo: image(source.logo),
    footer: {
      about: localized(footer.about, base.footer.about),
      address: localized(footer.address, base.footer.address),
      phone: text(footer.phone, "", 30),
      whatsapp: text(footer.whatsapp, "", 30),
      email: text(footer.email, "", 254),
      facebook: text(footer.facebook, ""),
      instagram: text(footer.instagram, ""),
      tiktok: text(footer.tiktok, ""),
    },
  };
}

/** أزواج الخلفية والنص التي يجب أن تبقى مقروءة */
export const contrastPairs: [ColorKey, ColorKey][] = [
  ["background", "text"], ["background", "mutedText"], ["background", "primary"], ["primary", "onPrimary"],
  ["navbarBg", "navbarText"], ["buttonBg", "buttonText"], ["cartBg", "cartText"],
  ["cardBg", "text"], ["productCardBg", "text"], ["tabsBg", "text"], ["footerBg", "footerText"],
];

export const weakPairs = (palette: Palette) =>
  contrastPairs.filter(([background, foreground]) => contrast(palette[background], palette[foreground]) < 4.5);
