/** يطابق frontend/src/features/theme-config/model.ts، لكنه يرفض الخطأ ولا يصححه */
export const THEME_IDS = ['theme-1', 'theme-2', 'atelier', 'volt', 'bloom', 'nexus', 'lumina'] as const;

const COLORS = ['background', 'text', 'mutedText', 'primary', 'onPrimary', 'border', 'navbarBg', 'navbarText',
  'buttonBg', 'buttonText', 'cartBg', 'cartText', 'cardBg', 'productCardBg', 'tabsBg', 'footerBg', 'footerText'];
const FONTS_AR = ['Cairo', 'Tajawal', 'Almarai', 'IBM Plex Sans Arabic', 'Noto Sans Arabic', 'Noto Kufi Arabic',
  'Changa', 'El Messiri', 'Readex Pro', 'Alexandria'];
const FONTS_EN = ['Inter', 'Poppins', 'Montserrat', 'Roboto', 'Open Sans', 'Lato', 'Playfair Display', 'DM Sans',
  'Nunito Sans', 'Work Sans'];
const BASE_SECTIONS = ['hero', 'banner', 'topProducts', 'latestProducts'] as const;
const EXTRA_SECTIONS = ['slider', 'drop', 'banners'] as const;
const ALL_SECTIONS = [...BASE_SECTIONS, ...EXTRA_SECTIONS] as const;

export class ThemeError extends Error {
  readonly field: string;
  constructor(field: string) {
    super(field);
    this.field = field;
  }
}

type Check = (value: unknown, path: string) => unknown;
const fail = (path: string): never => { throw new ThemeError(path || 'config'); };

const one = (allowed: readonly unknown[]): Check => (value, path) => (allowed.includes(value) ? value : fail(path));
const flag: Check = (value, path) => (typeof value === 'boolean' ? value : fail(path));
const string = (max: number): Check => (value, path) =>
  (typeof value === 'string' && value.length <= max && !/[<>]/.test(value) ? value : fail(path));
const intRange = (min: number, max: number): Check => (value, path) =>
  (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fail(path));
const color: Check = (value, path) =>
  (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : fail(path));
/** فارغ أو رابط https. لا data: لأن الصور تُرفع إلى التخزين */
const link: Check = (value, path) =>
  (value === '' || (typeof value === 'string' && value.length <= 500 && /^https:\/\/[^\s"'<>\\()]+$/.test(value))
    ? value : fail(path));
const optional = (check: Check): Check => (value, path) => (value === undefined ? undefined : check(value, path));
const array = (max: number, itemCheck: Check): Check => (value, path) => {
  if (!Array.isArray(value) || value.length > max) return fail(path);
  return value.map((item, i) => itemCheck(item, `${path}.${i}`));
};
const object = (shape: Record<string, Check>): Check => (value, path) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail(path);
  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, check] of Object.entries(shape)) {
    const parsed = check(source[key], path ? `${path}.${key}` : key);
    if (parsed !== undefined) result[key] = parsed;
  }
  return result;
};

const localized = object({ ar: string(300), en: string(300) });
const palette = object(Object.fromEntries(COLORS.map((key) => [key, color])));
const size = one(['sm', 'md', 'lg', 'xl']);
const cardElements = object({
  showPrice: flag,
  showBadge: flag,
  showAddToCart: flag,
  showDescription: flag,
  showRating: flag,
});
const cards = object({
  style: one(['bordered', 'elevated', 'minimal']), ratio: one(['square', 'portrait', 'landscape']),
  columns: one([2, 3, 4]), count: one([4, 8, 12]),
  elements: optional(cardElements),
});
const section = object({ type: one(ALL_SECTIONS), enabled: flag });
const sections: Check = (value, path) => {
  if (!Array.isArray(value) || value.length < BASE_SECTIONS.length || value.length > ALL_SECTIONS.length) return fail(path);
  const list = value.map((item, i) => section(item, `${path}.${i}`) as { type: string });
  const types = new Set(list.map((s) => s.type));
  if (types.size !== list.length) return fail(path);
  if (!BASE_SECTIONS.every((req) => types.has(req))) return fail(path);
  return list;
};

const socialItem = object({
  id: string(40),
  label: string(60),
  url: link,
  icon: link,
  enabled: flag,
});

const sliderItem = object({
  image: link,
  title: localized,
  link,
});

const sliderConfig = object({
  enabled: flag,
  autoplay: flag,
  intervalMs: intRange(1500, 15000),
  productId: string(80),
  slides: array(10, sliderItem),
});

const dropConfig = object({
  enabled: flag,
  title: localized,
  text: localized,
  campaignKey: string(100),
  ctaLabel: localized,
  ctaUrl: link,
  endsAt: string(40),
  productIds: array(20, string(80)),
});

const bannerItem = object({
  id: string(40),
  size: one(['sm', 'md', 'lg', 'full']),
  title: localized,
  text: localized,
  image: link,
  link,
  enabled: flag,
});

const tickerConfig = object({
  enabled: flag,
  position: one(['aboveNavbar', 'belowNavbar', 'afterSection']),
  afterSection: optional(one(ALL_SECTIONS)),
  speed: one(['slow', 'normal', 'fast']),
  items: array(10, localized),
});

const config = object({
  version: one([2]),
  themeId: one(THEME_IDS),
  colors: object({ light: palette, dark: palette }),
  fonts: object({ ar: one(FONTS_AR), en: one(FONTS_EN) }),
  sizes: object({ heading: size, description: size, button: size, productText: size }),
  corners: one(['none', 'soft', 'round']),
  sections,
  navbar: object({ style: one(['classic', 'centered', 'pill']), sticky: flag, showStoreName: optional(flag) }),
  hero: object({ style: one(['center', 'split', 'editorial']), title: localized, text: localized }),
  topProducts: cards,
  latestProducts: cards,
  banner: object({ title: localized, text: localized, image: link }),
  banners: optional(array(8, bannerItem)),
  slider: optional(sliderConfig),
  drop: optional(dropConfig),
  ticker: optional(tickerConfig),
  logo: link,
  footer: object({
    about: localized, address: localized, phone: string(30), whatsapp: string(30), email: string(254),
    facebook: link, instagram: link, tiktok: link,
    youtube: optional(link),
    socials: optional(array(10, socialItem)),
    showCopyright: optional(flag),
    copyright: optional(localized),
  }),
});

export interface ThemeConfig { version: 2; themeId: string; logo: string }

/** يعيد نسخة تحوي الحقول المعروفة فقط، أو يرمي ThemeError */
export const parseTheme = (input: unknown): ThemeConfig => config(input, '') as ThemeConfig;
