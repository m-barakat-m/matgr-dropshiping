"use client";

import { useTranslation } from "react-i18next";
import { useStoreId } from "@/features/dashboard/DashboardLayout";
import { errorKey } from "@/features/auth/errors";
import { uploadsToServer, uploadThemeImage } from "@/features/theme-config/api";
import { ApiError } from "@/lib/api";
import { arabicFonts, englishFonts } from "@/features/theme-config/fonts";
import { toDataImage } from "@/features/theme-config/image";
import {
  cardStyles, columnChoices, corners, countChoices, heroStyles, imageRatios, isLink, modes, navbarStyles, sizes,
  typeRoles, weakPairs, TEXT_LIMIT, type ColorKey, type Localized, type Mode, type ProductCards, type ThemeConfig,
} from "@/features/theme-config/model";
import { Button } from "@/widgets/Button";
import { FileField } from "@/widgets/FileField";
import { FormField } from "@/widgets/FormField";
import { SegmentedControl } from "@/widgets/SegmentedControl";
import { useToast } from "@/widgets/Toast";

export interface PanelProps {
  config: ThemeConfig;
  update: (change: Partial<ThemeConfig>) => void;
}

const group = "flex flex-col gap-3 rounded-lg border border-line p-3";

const colorGroups: { key: string; colors: ColorKey[] }[] = [
  { key: "page", colors: ["background", "text", "mutedText", "primary", "onPrimary", "border"] },
  { key: "navbar", colors: ["navbarBg", "navbarText", "cartBg", "cartText"] },
  { key: "controls", colors: ["buttonBg", "buttonText", "tabsBg"] },
  { key: "cards", colors: ["cardBg", "productCardBg"] },
  { key: "footer", colors: ["footerBg", "footerText"] },
];

export function ColorsPanel({ config, update, mode, onMode }: PanelProps & { mode: Mode; onMode: (mode: Mode) => void }) {
  const { t } = useTranslation();
  const palette = config.colors[mode];
  const weak = weakPairs(palette);
  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl label={t("themeStudio.mode")} value={mode} onChange={onMode}
        options={modes.map((value) => ({ value, label: t(`themes.modes.${value}`) }))} />
      {weak.length > 0 && (
        <div role="alert" className="rounded-lg border border-danger p-3 text-sm text-danger">
          <p className="font-bold">{t("themes.lowContrast")}</p>
          <ul>
            {weak.map(([background, foreground]) => (
              <li key={`${background}-${foreground}`}>
                {t(`themeStudio.colors.${foreground}`)} | {t(`themeStudio.colors.${background}`)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {colorGroups.map((section) => (
        <fieldset key={section.key} className={group}>
          <legend className="px-1 font-bold">{t(`themeStudio.colorGroups.${section.key}`)}</legend>
          {section.colors.map((key) => (
            <label key={key} className="flex min-h-11 items-center justify-between gap-3">
              <span>{t(`themeStudio.colors.${key}`)}</span>
              <input type="color" value={palette[key]} className="h-9 w-16 cursor-pointer rounded-md border border-input bg-bg"
                onChange={(event) => update({ colors: { ...config.colors, [mode]: { ...palette, [key]: event.target.value } } })} />
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

function Choice<T extends string | number>({ label, value, choices, prefix, onChange }: {
  label: string; value: T; choices: readonly T[]; prefix?: string; onChange: (value: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <FormField as="select" label={label} value={String(value)}
      options={choices.map((item) => ({ value: String(item), label: prefix ? t(`${prefix}.${String(item)}`) : String(item) }))}
      onChange={(event) => {
        const next = choices.find((item) => String(item) === event.target.value);
        if (next !== undefined) onChange(next);
      }} />
  );
}

export function LayoutPanel({ config, update }: PanelProps) {
  const { t } = useTranslation();
  const list = config.sections;

  function move(index: number, step: -1 | 1) {
    const next = [...list];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + step, 0, item);
    update({ sections: next });
  }

  return (
    <div className="flex flex-col gap-3">
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.sectionsOrder")}</legend>
        <ol className="flex flex-col gap-2">
          {list.map((section, index) => {
            const name = t(`themeStudio.sections.${section.type}`);
            return (
              <li key={section.type} className="flex items-center gap-2 rounded-md border border-line bg-surface p-2">
                <label className="flex min-h-11 flex-1 items-center gap-2">
                  <input type="checkbox" className="size-5" checked={section.enabled}
                    onChange={() => update({ sections: list.map((item, i) => (i === index ? { ...item, enabled: !item.enabled } : item)) })} />
                  {name}
                </label>
                <Button variant="secondary" disabled={index === 0} aria-label={t("themeStudio.moveUp", { name })} onClick={() => move(index, -1)}>↑</Button>
                <Button variant="secondary" disabled={index === list.length - 1} aria-label={t("themeStudio.moveDown", { name })} onClick={() => move(index, 1)}>↓</Button>
              </li>
            );
          })}
        </ol>
      </fieldset>
      <Choice label={t("themeStudio.navbarStyle")} value={config.navbar.style} choices={navbarStyles} prefix="themeStudio.navbars"
        onChange={(style) => update({ navbar: { ...config.navbar, style } })} />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={config.navbar.sticky}
          onChange={(event) => update({ navbar: { ...config.navbar, sticky: event.target.checked } })} />
        {t("themeStudio.sticky")}
      </label>
      <Choice label={t("themeStudio.heroStyle")} value={config.hero.style} choices={heroStyles} prefix="themeStudio.heroes"
        onChange={(style) => update({ hero: { ...config.hero, style } })} />
      <Choice label={t("themeStudio.corners")} value={config.corners} choices={corners} prefix="themeStudio.cornerNames"
        onChange={(value) => update({ corners: value })} />
    </div>
  );
}

export function CardsPanel({ config, update }: PanelProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      {(["topProducts", "latestProducts"] as const).map((key) => {
        const cards = config[key];
        const set = (change: Partial<ProductCards>) => update({ [key]: { ...cards, ...change } });
        return (
          <fieldset key={key} className={group}>
            <legend className="px-1 font-bold">{t(`themeStudio.sections.${key}`)}</legend>
            <Choice label={t("themeStudio.cardStyle")} value={cards.style} choices={cardStyles} prefix="themeStudio.cardStyles" onChange={(style) => set({ style })} />
            <Choice label={t("themeStudio.ratio")} value={cards.ratio} choices={imageRatios} prefix="themeStudio.ratios" onChange={(ratio) => set({ ratio })} />
            <Choice label={t("themeStudio.columns")} value={cards.columns} choices={columnChoices} onChange={(columns) => set({ columns })} />
            <Choice label={t("themeStudio.count")} value={cards.count} choices={countChoices} onChange={(count) => set({ count })} />
          </fieldset>
        );
      })}
    </div>
  );
}

export function FontsPanel({ config, update }: PanelProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.storeFont")}</legend>
        <p aria-hidden className="text-lg" style={{ fontFamily: `"${config.fonts.ar}"` }}>{t("themeStudio.fontSample")}</p>
        <FormField as="select" label={t("themeStudio.fontArabic")} value={config.fonts.ar}
          options={arabicFonts.map((font) => ({ value: font, label: font }))}
          onChange={(event) => {
            const next = arabicFonts.find((font) => font === event.target.value);
            if (next) update({ fonts: { ...config.fonts, ar: next } });
          }} />
        <p aria-hidden className="text-lg" dir="ltr" style={{ fontFamily: `"${config.fonts.en}"` }}>Aa Bb Cc 123</p>
        <FormField as="select" label={t("themeStudio.fontEnglish")} value={config.fonts.en}
          options={englishFonts.map((font) => ({ value: font, label: font }))}
          onChange={(event) => {
            const next = englishFonts.find((font) => font === event.target.value);
            if (next) update({ fonts: { ...config.fonts, en: next } });
          }} />
        <p className="text-sm text-muted">{t("themeStudio.fontHint")}</p>
      </fieldset>
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.sizesTitle")}</legend>
        {typeRoles.map((role) => (
          <Choice key={role} label={t(`themeStudio.roles.${role}`)} value={config.sizes[role]} choices={sizes} prefix="themeStudio.sizes"
            onChange={(size) => update({ sizes: { ...config.sizes, [role]: size } })} />
        ))}
      </fieldset>
    </div>
  );
}

interface ImageProps {
  label: string;
  kind: "logo" | "banner";
  value: string;
  maxWidth: number;
  onChange: (value: string) => void;
}

function ImageField({ label, kind, value, maxWidth, onChange }: ImageProps) {
  const storeId = useStoreId();
  const { t } = useTranslation();
  const toast = useToast();

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const image = await toDataImage(file, maxWidth);
      onChange(uploadsToServer && storeId ? await uploadThemeImage(storeId, kind, image) : image);
    } catch (error) {
      toast(t(error instanceof ApiError ? errorKey(error)
        : error instanceof Error && error.message === "imageSize" ? "themeStudio.imageTooBig" : "products.errors.imageType"), "danger");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <FileField label={label} accept="image/png,image/jpeg,image/webp" onChange={(event) => void pick(event.target.files?.[0])} />
      {value && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="h-14 max-w-40 rounded-md border border-line object-contain" />
          <Button variant="secondary" aria-label={t("common.remove", { label })} onClick={() => onChange("")}>{t("storefront.remove")}</Button>
        </div>
      )}
    </div>
  );
}

function Bilingual({ label, value, onChange }: { label: string; value: Localized; onChange: (value: Localized) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {(["ar", "en"] as const).map((language) => (
        <FormField key={language} label={`${label} | ${t(`themeStudio.languages.${language}`)}`} dir={language === "ar" ? "rtl" : "ltr"}
          maxLength={TEXT_LIMIT} value={value[language]} onChange={(event) => onChange({ ...value, [language]: event.target.value })} />
      ))}
    </>
  );
}

export function ContentPanel({ config, update }: PanelProps) {
  const { t } = useTranslation();
  const { hero, banner, footer } = config;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{t("themeStudio.emptyText")}</p>
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.identity")}</legend>
        <ImageField kind="logo" label={t("showcase.logo")} value={config.logo} maxWidth={400} onChange={(logo) => update({ logo })} />
      </fieldset>
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.sections.hero")}</legend>
        <Bilingual label={t("themeStudio.title")} value={hero.title} onChange={(title) => update({ hero: { ...hero, title } })} />
        <Bilingual label={t("themeStudio.text")} value={hero.text} onChange={(text) => update({ hero: { ...hero, text } })} />
      </fieldset>
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.sections.banner")}</legend>
        <ImageField kind="banner" label={t("themeStudio.bannerImage")} value={banner.image} maxWidth={1600} onChange={(image) => update({ banner: { ...banner, image } })} />
        <Bilingual label={t("themeStudio.title")} value={banner.title} onChange={(title) => update({ banner: { ...banner, title } })} />
        <Bilingual label={t("themeStudio.text")} value={banner.text} onChange={(text) => update({ banner: { ...banner, text } })} />
      </fieldset>
      <fieldset className={group}>
        <legend className="px-1 font-bold">{t("themeStudio.footer")}</legend>
        <Bilingual label={t("themeStudio.about")} value={footer.about} onChange={(about) => update({ footer: { ...footer, about } })} />
        <Bilingual label={t("themeStudio.address")} value={footer.address} onChange={(address) => update({ footer: { ...footer, address } })} />
        {(["phone", "whatsapp", "email", "facebook", "instagram", "tiktok"] as const).map((key) => {
          const social = key === "facebook" || key === "instagram" || key === "tiktok";
          return (
            <FormField key={key} label={t(`themeStudio.contacts.${key}`)} dir="ltr" maxLength={TEXT_LIMIT} value={footer[key]}
              error={social && footer[key] && !isLink(footer[key]) ? t("themeStudio.linkError") : undefined}
              onChange={(event) => update({ footer: { ...footer, [key]: event.target.value } })} />
          );
        })}
      </fieldset>
    </div>
  );
}
