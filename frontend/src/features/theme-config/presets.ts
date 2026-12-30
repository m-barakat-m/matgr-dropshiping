import type { ArabicFont, EnglishFont } from "./fonts";
import { colorKeys, type Palette, type ProductCards, type ThemeConfig, type ThemeId } from "./model";

/** القيم بترتيب colorKeys */
const palette = (values: string): Palette => {
  const list = values.split(" ");
  return Object.fromEntries(colorKeys.map((key, index) => [key, `#${list[index]}`])) as Palette;
};

const empty = { ar: "", en: "" };
const emptyFooter = {
  about: empty, address: empty, phone: "", whatsapp: "", email: "", facebook: "", instagram: "", tiktok: "",
};
const cards = (style: ProductCards["style"], ratio: ProductCards["ratio"], columns: ProductCards["columns"]): ProductCards =>
  ({ style, ratio, columns, count: 8 });

type Order = ThemeConfig["sections"][number]["type"][];

/** ترتيب أقسام الصفحة الرئيسية لكل قالب (اختيار Karem) */
const orders: Record<ThemeId, Order> = {
  "theme-1": ["hero", "topProducts", "banner", "latestProducts"],
  "theme-2": ["hero", "banner", "latestProducts", "topProducts"],
  atelier: ["hero", "latestProducts", "banner", "topProducts"],
  volt: ["banner", "topProducts", "hero", "latestProducts"],
  bloom: ["hero", "topProducts", "latestProducts", "banner"],
  nexus: ["hero", "latestProducts", "topProducts", "banner"],
  lumina: ["banner", "hero", "latestProducts", "topProducts"],
};

interface Look {
  light: string;
  dark: string;
  fonts: { ar: ArabicFont; en: EnglishFont };
  corners: ThemeConfig["corners"];
  navbar: ThemeConfig["navbar"]["style"];
  hero: ThemeConfig["hero"]["style"];
  top: ProductCards;
  latest: ProductCards;
}

/* background text mutedText primary onPrimary border navbarBg navbarText buttonBg buttonText cartBg cartText cardBg productCardBg tabsBg footerBg footerText */
const looks: Record<ThemeId, Look> = {
  "theme-1": {
    light: "f7faff 0f1e3a 425475 1d4ed8 ffffff d6e2f5 ffffff 0f1e3a 1d4ed8 ffffff 163ba3 ffffff edf4ff ffffff e3ecfc 0b162b eaf0fb",
    dark: "0a1222 ecf3ff 9db2d4 60a5fa 0a1222 1f3152 0e182e ecf3ff 60a5fa 0a1222 93c5fd 0a1222 111e36 152440 182947 060b14 dce7fa",
    fonts: { ar: "Cairo", en: "Inter" }, corners: "soft", navbar: "classic", hero: "split",
    top: cards("bordered", "square", 4), latest: cards("bordered", "square", 4),
  },
  "theme-2": {
    light: "fbf7f2 2b1e14 6b5240 8a4b26 ffffff e8dac8 faf5ee 2b1e14 703c1d ffffff 2b1e14 fbf7f2 f3ebe0 ffffff ecdfd0 241810 f4e9dc",
    dark: "16100b f7ede1 c9b39c df9c6b 16100b 38291d 1d150f f7ede1 df9c6b 16100b eab68e 16100b 211811 261c14 2b2017 0f0a07 ecdccb",
    fonts: { ar: "IBM Plex Sans Arabic", en: "Work Sans" }, corners: "soft", navbar: "classic", hero: "split",
    top: cards("bordered", "square", 3), latest: cards("elevated", "square", 4),
  },
  atelier: {
    light: "faf9f6 1c1915 5c554b 5e503f ffffff e5dfd5 faf9f6 1c1915 1c1915 faf9f6 443a2e faf9f6 f2ede6 ffffff e9e2d8 161310 f0ebe3",
    dark: "100e0c f5f1eb b8afa2 d6c2a8 100e0c 2e2923 151310 f5f1eb d6c2a8 100e0c e5d5bf 100e0c 1a1714 1f1b17 241f1a 0a0908 e8e1d7",
    fonts: { ar: "El Messiri", en: "Playfair Display" }, corners: "soft", navbar: "classic", hero: "editorial",
    top: cards("minimal", "portrait", 3), latest: cards("minimal", "portrait", 4),
  },
  volt: {
    light: "f4faf7 0b231b 3d5c50 046c4e ffffff cfe3d9 ffffff 0b231b 046c4e ffffff 0b231b f4faf7 e8f4ee ffffff dceddf 071913 e4f3eb",
    dark: "07120e ecfff6 8ebfb0 34d399 07120e 1c382e 0b1c16 ecfff6 34d399 07120e 6ee7b7 07120e 0f241c 132b22 163328 040c09 d6f5e6",
    fonts: { ar: "Alexandria", en: "DM Sans" }, corners: "soft", navbar: "pill", hero: "split",
    top: cards("bordered", "square", 4), latest: cards("elevated", "square", 4),
  },
  bloom: {
    light: "fff7fa 3b1526 73455a a61e5b ffffff f2d5e2 ffffff 3b1526 a61e5b ffffff 861648 ffffff fcecf2 ffffff f7dfe9 2e101e f9e4ec",
    dark: "1a0c13 fcecf2 d4a8bb f472b6 1a0c13 422131 24111b fcecf2 f472b6 1a0c13 f9a8d4 1a0c13 29141e 301723 361a28 12070d f0d3e0",
    fonts: { ar: "Almarai", en: "Nunito Sans" }, corners: "round", navbar: "pill", hero: "center",
    top: cards("elevated", "square", 4), latest: cards("elevated", "portrait", 3),
  },
  nexus: {
    light: "f5f8fd 08142b 415475 0052cc ffffff d5e1f5 ffffff 08142b 0052cc ffffff 08142b f5f8fd eaf0fa ffffff e1eaf7 060f21 e3ecfa",
    dark: "060c18 eff4ff 9bb2d9 60a5fa 060c18 1c2c4a 0b1426 eff4ff 60a5fa 060c18 93c5fd 060c18 0e192e 12203b 162645 040810 dbe6fa",
    fonts: { ar: "Alexandria", en: "Inter" }, corners: "soft", navbar: "pill", hero: "split",
    top: cards("bordered", "square", 4), latest: cards("elevated", "landscape", 3),
  },
  lumina: {
    light: "fbf9f5 241b11 63523f 854d1e ffffff e6dccb fbf9f5 241b11 6e3f18 ffffff 241b11 fbf9f5 f2ece1 ffffff e9e0d1 1b140d f0e8db",
    dark: "120d08 f7efe3 c4b199 e3a857 120d08 332619 19120c f7efe3 e3a857 120d08 f0c47f 120d08 1e160f 241b12 291f14 0c0805 e8dccb",
    fonts: { ar: "El Messiri", en: "Playfair Display" }, corners: "soft", navbar: "centered", hero: "editorial",
    top: cards("minimal", "portrait", 3), latest: cards("elevated", "square", 4),
  },
};

export function preset(themeId: ThemeId): ThemeConfig {
  const look = looks[themeId];
  return {
    version: 2,
    themeId,
    colors: { light: palette(look.light), dark: palette(look.dark) },
    fonts: look.fonts,
    sizes: { heading: "md", description: "md", button: "md", productText: "md" },
    corners: look.corners,
    sections: orders[themeId].map((type) => ({ type, enabled: true })),
    navbar: { style: look.navbar, sticky: true },
    hero: { style: look.hero, title: empty, text: empty },
    topProducts: look.top,
    latestProducts: look.latest,
    banner: { title: empty, text: empty, image: "" },
    logo: "",
    footer: emptyFooter,
  };
}

export const defaultThemeId: ThemeId = "theme-1";
