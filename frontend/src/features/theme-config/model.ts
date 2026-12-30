/**
 * إعداد قالب المتجر، الإصدار 2. الخادم يجب أن يطبق التحقق نفسه (REQUIREMENTS.md البند 10):
 * ألوان hex، وقيم من قوائم مغلقة، ونصوص محدودة الطول، بلا HTML أو CSS حر.
 */
import { contrast } from "@/features/themes/model";
import { arabicFonts, englishFonts, type ArabicFont, type EnglishFont } from "./fonts";

export const themeIds = ["theme-1", "theme-2", "atelier", "volt", "bloom", "nexus", "lumina"] as const;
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
export const extraSectionTypes = ["slider", "drop", "banners"] as const;
export const allSectionTypes = [...sectionTypes, ...extraSectionTypes] as const;
export type SectionType = (typeof allSectionTypes)[number];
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
export const bannerSizes = ["sm", "md", "lg", "full"] as const;
export const tickerPositions = ["aboveNavbar", "belowNavbar", "afterSection"] as const;
export const tickerSpeeds = ["slow", "normal", "fast"] as const;

export interface CardElements {
  showPrice: boolean;
  showBadge: boolean;
  showAddToCart: boolean;
  showDescription: boolean;
  showRating: boolean;
}

export const defaultCardElements: CardElements = {
  showPrice: true,
  showBadge: true,
  showAddToCart: true,
  showDescription: false,
  showRating: false,
};

export interface ProductCards {
  style: (typeof cardStyles)[number];
  ratio: (typeof imageRatios)[number];
  columns: (typeof columnChoices)[number];
  count: (typeof countChoices)[number];
  elements?: CardElements;
}

/** نص بلغتي المتجر، والفارغ يعني النص الافتراضي المترجم */
export type Localized = Record<"ar" | "en", string>;

export interface SocialItem {
  id: string;
  label: string;
  url: string;
  icon: string;
  enabled: boolean;
}

export interface SliderItem {
  image: string;
  title: Localized;
  link: string;
}

export interface SliderConfig {
  enabled: boolean;
  autoplay: boolean;
  intervalMs: number;
  productId: string;
  slides: SliderItem[];
}

export interface DropConfig {
  enabled: boolean;
  title: Localized;
  text: Localized;
  campaignKey: string;
  ctaLabel: Localized;
  ctaUrl: string;
  endsAt: string;
  productIds: string[];
}

export interface BannerItem {
  id: string;
  size: (typeof bannerSizes)[number];
  title: Localized;
  text: Localized;
  image: string;
  link: string;
  enabled: boolean;
}

export interface TickerConfig {
  enabled: boolean;
  position: (typeof tickerPositions)[number];
  afterSection?: SectionType;
  speed: (typeof tickerSpeeds)[number];
  items: Localized[];
}

export interface ThemeConfig {
  version: 2;
  themeId: ThemeId;
  colors: Record<Mode, Palette>;
  /** خطان يختارهما المتجر من العشرين: عربي وإنجليزي. الأحجام وحدها تختلف بين العناصر */
  fonts: { ar: ArabicFont; en: EnglishFont };
  sizes: Record<TypeRole, Size>;
  corners: (typeof corners)[number];
  sections: Section[];
  navbar: { style: (typeof navbarStyles)[number]; sticky: boolean; showStoreName?: boolean };
  hero: { style: (typeof heroStyles)[number]; title: Localized; text: Localized };
  topProducts: ProductCards;
  latestProducts: ProductCards;
  banner: { title: Localized; text: Localized; image: string };
  banners?: BannerItem[];
  slider?: SliderConfig;
  drop?: DropConfig;
  ticker?: TickerConfig;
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
    youtube?: string;
    socials?: SocialItem[];
    showCopyright?: boolean;
    copyright?: Localized;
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

const safeLink = (value: unknown) => (typeof value === "string" && isLink(value) ? value : "");
const emptyText: Localized = { ar: "", en: "" };
const intRange = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? value : fallback;

function parseCardElements(value: unknown): CardElements | undefined {
  if (!isRecord(value)) return undefined;
  return {
    showPrice: typeof value.showPrice === "boolean" ? value.showPrice : defaultCardElements.showPrice,
    showBadge: typeof value.showBadge === "boolean" ? value.showBadge : defaultCardElements.showBadge,
    showAddToCart: typeof value.showAddToCart === "boolean" ? value.showAddToCart : defaultCardElements.showAddToCart,
    showDescription: typeof value.showDescription === "boolean" ? value.showDescription : defaultCardElements.showDescription,
    showRating: typeof value.showRating === "boolean" ? value.showRating : defaultCardElements.showRating,
  };
}

function cards(value: unknown, fallback: ProductCards): ProductCards {
  const source = record(value);
  const elements = parseCardElements(source.elements);
  return {
    style: oneOf(cardStyles, source.style, fallback.style),
    ratio: oneOf(imageRatios, source.ratio, fallback.ratio),
    columns: oneOf(columnChoices, source.columns, fallback.columns),
    count: oneOf(countChoices, source.count, fallback.count),
    ...(elements ? { elements } : {}),
  };
}

function sections(value: unknown, fallback: Section[]): Section[] {
  if (!Array.isArray(value)) return fallback;
  const seen = new Map<SectionType, boolean>();
  for (const item of value) {
    const { type, enabled } = record(item);
    if (allSectionTypes.includes(type as SectionType) && !seen.has(type as SectionType)) {
      seen.set(type as SectionType, enabled === true);
    }
  }
  for (const item of fallback) if (!seen.has(item.type)) seen.set(item.type, item.enabled);
  return [...seen].map(([type, enabled]) => ({ type, enabled }));
}

function parseBanners(value: unknown): BannerItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.slice(0, 8).map((raw, i) => {
    const item = record(raw);
    return {
      id: text(item.id, `b-${i}`, 40),
      size: oneOf(bannerSizes, item.size, "md"),
      title: localized(item.title, emptyText),
      text: localized(item.text, emptyText),
      image: image(item.image),
      link: safeLink(item.link),
      enabled: item.enabled !== false,
    };
  });
}

function parseSlider(value: unknown): SliderConfig | undefined {
  if (!isRecord(value)) return undefined;
  const slides = Array.isArray(value.slides)
    ? value.slides.slice(0, 10).map((raw) => {
      const item = record(raw);
      return { image: image(item.image), title: localized(item.title, emptyText), link: safeLink(item.link) };
    })
    : [];
  return {
    enabled: value.enabled === true,
    autoplay: value.autoplay !== false,
    intervalMs: intRange(value.intervalMs, 1500, 15000, 5000),
    productId: text(value.productId, "", 80),
    slides,
  };
}

function parseDrop(value: unknown): DropConfig | undefined {
  if (!isRecord(value)) return undefined;
  const productIds = Array.isArray(value.productIds)
    ? value.productIds.slice(0, 20).map((id) => text(id, "", 80)).filter(Boolean)
    : [];
  return {
    enabled: value.enabled === true,
    title: localized(value.title, emptyText),
    text: localized(value.text, emptyText),
    campaignKey: text(value.campaignKey, "", 100),
    ctaLabel: localized(value.ctaLabel, emptyText),
    ctaUrl: safeLink(value.ctaUrl),
    endsAt: text(value.endsAt, "", 40),
    productIds,
  };
}

function parseTicker(value: unknown): TickerConfig | undefined {
  if (!isRecord(value)) return undefined;
  const items = Array.isArray(value.items) ? value.items.slice(0, 10).map((raw) => localized(raw, emptyText)) : [];
  const afterSection = allSectionTypes.includes(value.afterSection as SectionType)
    ? (value.afterSection as SectionType)
    : undefined;
  return {
    enabled: value.enabled === true,
    position: oneOf(tickerPositions, value.position, "belowNavbar"),
    ...(afterSection ? { afterSection } : {}),
    speed: oneOf(tickerSpeeds, value.speed, "normal"),
    items,
  };
}

function parseSocials(value: unknown): SocialItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.slice(0, 10).map((raw, i) => {
    const item = record(raw);
    return {
      id: text(item.id, `social-${i}`, 40),
      label: text(item.label, "", 60),
      url: safeLink(item.url),
      icon: safeLink(item.icon),
      enabled: item.enabled !== false,
    };
  });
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
  const banners = parseBanners(source.banners);
  const slider = parseSlider(source.slider);
  const drop = parseDrop(source.drop);
  const ticker = parseTicker(source.ticker);
  const socials = parseSocials(footer.socials);
  const youtube = typeof footer.youtube === "string" ? text(footer.youtube, "") : undefined;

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
      ...(typeof navbar.showStoreName === "boolean" ? { showStoreName: navbar.showStoreName } : {}),
    },
    hero: { style: oneOf(heroStyles, hero.style, base.hero.style), title: localized(hero.title, base.hero.title), text: localized(hero.text, base.hero.text) },
    topProducts: cards(source.topProducts, base.topProducts),
    latestProducts: cards(source.latestProducts, base.latestProducts),
    banner: { title: localized(banner.title, base.banner.title), text: localized(banner.text, base.banner.text), image: image(banner.image) },
    ...(banners ? { banners } : {}),
    ...(slider ? { slider } : {}),
    ...(drop ? { drop } : {}),
    ...(ticker ? { ticker } : {}),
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
      ...(youtube !== undefined ? { youtube } : {}),
      ...(socials ? { socials } : {}),
      ...(typeof footer.showCopyright === "boolean" ? { showCopyright: footer.showCopyright } : {}),
      ...(isRecord(footer.copyright) ? { copyright: localized(footer.copyright, emptyText) } : {}),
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
