/** يطابق frontend/src/features/theme-config/model.ts، لكنه يرفض الخطأ ولا يصححه */
export const THEME_IDS = ['theme-1', 'theme-2', 'atelier', 'volt', 'bloom'] as const;

const COLORS = ['background', 'text', 'mutedText', 'primary', 'onPrimary', 'border', 'navbarBg', 'navbarText',
  'buttonBg', 'buttonText', 'cartBg', 'cartText', 'cardBg', 'productCardBg', 'tabsBg', 'footerBg', 'footerText'];
const FONTS_AR = ['Cairo', 'Tajawal', 'Almarai', 'IBM Plex Sans Arabic', 'Noto Sans Arabic', 'Noto Kufi Arabic',
  'Changa', 'El Messiri', 'Readex Pro', 'Alexandria'];
const FONTS_EN = ['Inter', 'Poppins', 'Montserrat', 'Roboto', 'Open Sans', 'Lato', 'Playfair Display', 'DM Sans',
  'Nunito Sans', 'Work Sans'];
const SECTIONS = ['hero', 'banner', 'topProducts', 'latestProducts'];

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
const color: Check = (value, path) =>
  (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : fail(path));
/** فارغ أو رابط https. لا data: لأن الصور تُرفع إلى التخزين */
const link: Check = (value, path) =>
  (value === '' || (typeof value === 'string' && value.length <= 500 && /^https:\/\/[^\s"'<>\\()]+$/.test(value))
    ? value : fail(path));
const object = (shape: Record<string, Check>): Check => (value, path) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail(path);
  const source = value as Record<string, unknown>;
  return Object.fromEntries(Object.entries(shape).map(([key, check]) =>
    [key, check(source[key], path ? `${path}.${key}` : key)]));
};

const localized = object({ ar: string(300), en: string(300) });
const palette = object(Object.fromEntries(COLORS.map((key) => [key, color])));
const size = one(['sm', 'md', 'lg', 'xl']);
const cards = object({
  style: one(['bordered', 'elevated', 'minimal']), ratio: one(['square', 'portrait', 'landscape']),
  columns: one([2, 3, 4]), count: one([4, 8, 12]),
});
const section = object({ type: one(SECTIONS), enabled: flag });
const sections: Check = (value, path) => {
  if (!Array.isArray(value) || value.length !== SECTIONS.length) return fail(path);
  const list = value.map((item, i) => section(item, `${path}.${i}`) as { type: string });
  return new Set(list.map((s) => s.type)).size === list.length ? list : fail(path);
};

const config = object({
  version: one([2]),
  themeId: one(THEME_IDS),
  colors: object({ light: palette, dark: palette }),
  fonts: object({ ar: one(FONTS_AR), en: one(FONTS_EN) }),
  sizes: object({ heading: size, description: size, button: size, productText: size }),
  corners: one(['none', 'soft', 'round']),
  sections,
  navbar: object({ style: one(['classic', 'centered', 'pill']), sticky: flag }),
  hero: object({ style: one(['center', 'split', 'editorial']), title: localized, text: localized }),
  topProducts: cards,
  latestProducts: cards,
  banner: object({ title: localized, text: localized, image: link }),
  logo: link,
  footer: object({
    about: localized, address: localized, phone: string(30), whatsapp: string(30), email: string(254),
    facebook: link, instagram: link, tiktok: link,
  }),
});

export interface ThemeConfig { version: 2; themeId: string; logo: string }

/** يعيد نسخة تحوي الحقول المعروفة فقط، أو يرمي ThemeError */
export const parseTheme = (input: unknown): ThemeConfig => config(input, '') as ThemeConfig;
