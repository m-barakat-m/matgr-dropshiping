import type { ArabicFont, EnglishFont } from "./fonts";
import { colorKeys, type Palette, type ProductCards, type Size, type ThemeConfig, type ThemeId } from "./model";

/** القيم بترتيب colorKeys */
const palette = (values: string): Palette => {
  const list = values.split(" ");
  return Object.fromEntries(colorKeys.map((key, index) => [key, `#${list[index]}`])) as Palette;
};

const type = (fontAr: ArabicFont, fontEn: EnglishFont, size: Size = "md") => ({ fontAr, fontEn, size });
const empty = { ar: "", en: "" };
const emptyFooter = {
  about: empty, address: empty, phone: "", whatsapp: "", email: "", facebook: "", instagram: "", tiktok: "",
};
const cards = (style: ProductCards["style"], ratio: ProductCards["ratio"], columns: ProductCards["columns"]): ProductCards =>
  ({ style, ratio, columns, count: 8 });

interface Look {
  light: string;
  dark: string;
  heading: [ArabicFont, EnglishFont];
  body: [ArabicFont, EnglishFont];
  corners: ThemeConfig["corners"];
  navbar: ThemeConfig["navbar"]["style"];
  hero: ThemeConfig["hero"]["style"];
  top: ProductCards;
  latest: ProductCards;
}

/* background text mutedText primary onPrimary border navbarBg navbarText buttonBg buttonText cartBg cartText cardBg productCardBg tabsBg footerBg footerText */
const looks: Record<ThemeId, Look> = {
  "theme-1": {
    light: "ffffff 0f172a 475569 1d4ed8 ffffff e2e8f0 ffffff 0f172a 1d4ed8 ffffff 0f172a ffffff f8fafc ffffff f1f5f9 0f172a f1f5f9",
    dark: "0f172a f1f5f9 94a3b8 60a5fa 0f172a 334155 111c33 f1f5f9 60a5fa 0f172a f1f5f9 0f172a 1e293b 1e293b 1e293b 020617 cbd5e1",
    heading: ["Cairo", "Inter"], body: ["Cairo", "Inter"], corners: "soft", navbar: "classic", hero: "split",
    top: cards("bordered", "square", 4), latest: cards("bordered", "square", 4),
  },
  "theme-2": {
    light: "fffbf5 3b2418 6b5145 9a3412 ffffff efdcc8 7c2d12 fff7ed 9a3412 ffffff fdba74 431407 fff4e6 ffffff ffedd5 431407 fed7aa",
    dark: "1c1210 fdf2e9 d6bcae fb923c 1c1210 4a352c 2a1a15 fdf2e9 fb923c 1c1210 fdba74 431407 2a1a15 2a1a15 2a1a15 120b09 e7d3c5",
    heading: ["El Messiri", "Playfair Display"], body: ["Tajawal", "Lato"], corners: "soft", navbar: "centered", hero: "center",
    top: cards("elevated", "square", 3), latest: cards("elevated", "square", 3),
  },
  atelier: {
    light: "faf9f7 1c1917 57534e 1c1917 ffffff e7e5e4 faf9f7 1c1917 1c1917 ffffff 1c1917 ffffff f5f5f4 faf9f7 f5f5f4 1c1917 e7e5e4",
    dark: "141210 f5f5f4 a8a29e e7e5e4 1c1917 3a3531 141210 f5f5f4 e7e5e4 1c1917 e7e5e4 1c1917 1f1c19 141210 1f1c19 0c0a09 d6d3d1",
    heading: ["El Messiri", "Playfair Display"], body: ["IBM Plex Sans Arabic", "DM Sans"], corners: "none", navbar: "centered", hero: "editorial",
    top: cards("minimal", "portrait", 3), latest: cards("minimal", "portrait", 4),
  },
  volt: {
    light: "ffffff 09090b 52525b 4d7c0f ffffff e4e4e7 09090b fafafa 09090b bef264 bef264 09090b f4f4f5 ffffff f4f4f5 09090b d4d4d8",
    dark: "09090b fafafa a1a1aa bef264 09090b 27272a 000000 fafafa bef264 09090b bef264 09090b 18181b 18181b 18181b 000000 d4d4d8",
    heading: ["Changa", "Montserrat"], body: ["Readex Pro", "Work Sans"], corners: "none", navbar: "classic", hero: "split",
    top: cards("bordered", "portrait", 4), latest: cards("bordered", "square", 4),
  },
  bloom: {
    light: "fff7f9 3f1d2b 75505f a61e5b ffffff f6d5e1 ffffff 3f1d2b a61e5b ffffff 3f1d2b ffffff ffe9f0 ffffff ffe4ee 4a1d32 fbe7ee",
    dark: "1f1016 fdeef3 d3aebc f472b6 1f1016 4c2b39 2b1620 fdeef3 f472b6 1f1016 fdeef3 3f1d2b 2b1620 2b1620 2b1620 150a0f ecd5de",
    heading: ["Alexandria", "Poppins"], body: ["Almarai", "Nunito Sans"], corners: "round", navbar: "pill", hero: "center",
    top: cards("elevated", "square", 4), latest: cards("elevated", "portrait", 3),
  },
};

export function preset(themeId: ThemeId): ThemeConfig {
  const look = looks[themeId];
  return {
    version: 2,
    themeId,
    colors: { light: palette(look.light), dark: palette(look.dark) },
    typography: {
      heading: type(look.heading[0], look.heading[1]),
      description: type(look.body[0], look.body[1]),
      button: type(look.body[0], look.body[1]),
      productText: type(look.body[0], look.body[1]),
    },
    corners: look.corners,
    sections: [
      { type: "hero", enabled: true },
      { type: "topProducts", enabled: true },
      { type: "banner", enabled: true },
      { type: "latestProducts", enabled: true },
    ],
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
