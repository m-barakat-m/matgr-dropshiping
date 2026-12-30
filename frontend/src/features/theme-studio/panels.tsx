"use client";

import { useTranslation } from "react-i18next";
import { useStoreId } from "@/features/dashboard/DashboardLayout";
import { errorKey } from "@/features/auth/errors";
import { uploadsToServer, uploadThemeImage } from "@/features/theme-config/api";
import { ApiError } from "@/lib/api";
import { arabicFonts, englishFonts } from "@/features/theme-config/fonts";
import { toDataImage } from "@/features/theme-config/image";
import {
  allSectionTypes, bannerSizes, cardStyles, columnChoices, corners, countChoices, defaultCardElements,
  heroStyles, imageRatios, isLink, modes, navbarStyles, sizes, tickerPositions, tickerSpeeds,
  typeRoles, weakPairs, TEXT_LIMIT, type CardElements, type ColorKey, type Localized, type Mode,
  type ProductCards, type ThemeConfig,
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
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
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
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5" checked={config.navbar.showStoreName === true}
          onChange={(event) => update({ navbar: { ...config.navbar, showStoreName: event.target.checked } })} />
        {isAr ? "إظهار اسم المتجر بجانب اللوجو في النافبار" : "Show store name beside logo in navbar"}
      </label>
      <Choice label={t("themeStudio.heroStyle")} value={config.hero.style} choices={heroStyles} prefix="themeStudio.heroes"
        onChange={(style) => update({ hero: { ...config.hero, style } })} />
      <Choice label={t("themeStudio.corners")} value={config.corners} choices={corners} prefix="themeStudio.cornerNames"
        onChange={(value) => update({ corners: value })} />
    </div>
  );
}

export function CardsPanel({ config, update }: PanelProps) {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const elementLabels: [keyof CardElements, string][] = [
    ["showPrice", isAr ? "إظهار السعر" : "Show price"],
    ["showBadge", isAr ? "إظهار الشارة" : "Show badge"],
    ["showAddToCart", isAr ? "إظهار زر الطلب / السلة" : "Show order / cart button"],
    ["showDescription", isAr ? "إظهار الوصف المختصر" : "Show short description"],
    ["showRating", isAr ? "إظهار التقييم" : "Show rating"],
  ];
  return (
    <div className="flex flex-col gap-3">
      {(["topProducts", "latestProducts"] as const).map((key) => {
        const cards = config[key];
        const elements = cards.elements ?? defaultCardElements;
        const set = (change: Partial<ProductCards>) => update({ [key]: { ...cards, ...change } });
        return (
          <fieldset key={key} className={group}>
            <legend className="px-1 font-bold">{t(`themeStudio.sections.${key}`)}</legend>
            <Choice label={t("themeStudio.cardStyle")} value={cards.style} choices={cardStyles} prefix="themeStudio.cardStyles" onChange={(style) => set({ style })} />
            <Choice label={t("themeStudio.ratio")} value={cards.ratio} choices={imageRatios} prefix="themeStudio.ratios" onChange={(ratio) => set({ ratio })} />
            <Choice label={t("themeStudio.columns")} value={cards.columns} choices={columnChoices} onChange={(columns) => set({ columns })} />
            <Choice label={t("themeStudio.count")} value={cards.count} choices={countChoices} onChange={(count) => set({ count })} />
            <div className="border-t border-line pt-2">
              <p className="mb-1 text-sm font-bold">{isAr ? "عناصر بطاقة المنتج" : "Card elements"}</p>
              {elementLabels.map(([field, label]) => (
                <label key={field} className="flex min-h-10 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={elements[field]}
                    onChange={(event) => set({ elements: { ...elements, [field]: event.target.checked } })} />
                  {label}
                </label>
              ))}
            </div>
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
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const { hero, banner, footer } = config;
  const ticker = config.ticker ?? { enabled: false, position: "belowNavbar" as const, speed: "normal" as const, items: [] };
  const slider = config.slider ?? { enabled: false, autoplay: true, intervalMs: 5000, productId: "", slides: [] };
  const drop = config.drop ?? {
    enabled: false,
    title: { ar: "", en: "" },
    text: { ar: "", en: "" },
    campaignKey: "",
    ctaLabel: { ar: "", en: "" },
    ctaUrl: "",
    endsAt: "",
    productIds: [],
  };
  const banners = config.banners ?? [];
  const socials = footer.socials ?? [];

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
        <legend className="px-1 font-bold">{isAr ? "شريط الأخبار المتحرك" : "Announcement Ticker"}</legend>
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={ticker.enabled}
            onChange={(e) => update({ ticker: { ...ticker, enabled: e.target.checked } })} />
          {isAr ? "تفعيل شريط الأخبار" : "Enable ticker"}
        </label>
        <Choice label={isAr ? "الموضع" : "Position"} value={ticker.position} choices={tickerPositions}
          onChange={(position) => update({ ticker: { ...ticker, position } })} />
        {ticker.position === "afterSection" && (
          <Choice label={isAr ? "أسفل القسم" : "After section"} value={ticker.afterSection ?? "hero"} choices={allSectionTypes}
            onChange={(afterSection) => update({ ticker: { ...ticker, afterSection } })} />
        )}
        <Choice label={isAr ? "السرعة" : "Speed"} value={ticker.speed} choices={tickerSpeeds}
          onChange={(speed) => update({ ticker: { ...ticker, speed } })} />
        {ticker.items.map((item, idx) => (
          <div key={idx} className="flex flex-col gap-2 rounded-md border border-line p-2">
            <Bilingual label={`${isAr ? "رسالة" : "Message"} ${idx + 1}`} value={item}
              onChange={(next) => update({ ticker: { ...ticker, items: ticker.items.map((it, i) => (i === idx ? next : it)) } })} />
            <Button variant="secondary" onClick={() => update({ ticker: { ...ticker, items: ticker.items.filter((_, i) => i !== idx) } })}>
              {isAr ? "حذف الرسالة" : "Remove message"}
            </Button>
          </div>
        ))}
        <Button variant="secondary" disabled={ticker.items.length >= 10}
          onClick={() => update({ ticker: { ...ticker, items: [...ticker.items, { ar: "", en: "" }] } })}>
          {isAr ? "+ إضافة رسالة" : "+ Add message"}
        </Button>
      </fieldset>

      <fieldset className={group}>
        <legend className="px-1 font-bold">{isAr ? "السلايدر التلقائي" : "Auto Slider"}</legend>
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={slider.enabled}
            onChange={(e) => update({ slider: { ...slider, enabled: e.target.checked } })} />
          {isAr ? "تفعيل السلايدر" : "Enable slider"}
        </label>
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={slider.autoplay}
            onChange={(e) => update({ slider: { ...slider, autoplay: e.target.checked } })} />
          {isAr ? "حركة تلقائية" : "Autoplay"}
        </label>
        <FormField label={isAr ? "الفاصل الزمني (مللي ثانية)" : "Interval (ms)"} type="number" min={1500} max={15000}
          value={String(slider.intervalMs)}
          onChange={(e) => update({ slider: { ...slider, intervalMs: Math.min(15000, Math.max(1500, Number(e.target.value) || 5000)) } })} />
        <FormField label={isAr ? "معرف المنتج المرتبط" : "Linked product ID"} dir="ltr" value={slider.productId}
          onChange={(e) => update({ slider: { ...slider, productId: e.target.value } })} />
        {slider.slides.map((slide, idx) => (
          <div key={idx} className="flex flex-col gap-2 rounded-md border border-line p-2">
            <FormField label={isAr ? "رابط الصورة (https)" : "Image URL (https)"} dir="ltr" value={slide.image}
              onChange={(e) => update({ slider: { ...slider, slides: slider.slides.map((s, i) => (i === idx ? { ...s, image: e.target.value } : s)) } })} />
            <Bilingual label={t("themeStudio.title")} value={slide.title}
              onChange={(title) => update({ slider: { ...slider, slides: slider.slides.map((s, i) => (i === idx ? { ...s, title } : s)) } })} />
            <FormField label={isAr ? "رابط الوجهة (https)" : "Link URL (https)"} dir="ltr" value={slide.link}
              onChange={(e) => update({ slider: { ...slider, slides: slider.slides.map((s, i) => (i === idx ? { ...s, link: e.target.value } : s)) } })} />
            <Button variant="secondary" onClick={() => update({ slider: { ...slider, slides: slider.slides.filter((_, i) => i !== idx) } })}>
              {isAr ? "حذف الشريحة" : "Remove slide"}
            </Button>
          </div>
        ))}
        <Button variant="secondary" disabled={slider.slides.length >= 10}
          onClick={() => update({ slider: { ...slider, slides: [...slider.slides, { image: "", title: { ar: "", en: "" }, link: "" }] } })}>
          {isAr ? "+ إضافة شريحة" : "+ Add slide"}
        </Button>
      </fieldset>

      <fieldset className={group}>
        <legend className="px-1 font-bold">{isAr ? "إسقاط الحملة الإعلانية (Drop)" : "Campaign Drop"}</legend>
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={drop.enabled}
            onChange={(e) => update({ drop: { ...drop, enabled: e.target.checked } })} />
          {isAr ? "تفعيل قسم الإسقاط" : "Enable drop"}
        </label>
        <FormField label={isAr ? "معرف الحملة الإعلانية" : "Campaign key"} dir="ltr" value={drop.campaignKey}
          onChange={(e) => update({ drop: { ...drop, campaignKey: e.target.value } })} />
        <Bilingual label={t("themeStudio.title")} value={drop.title}
          onChange={(title) => update({ drop: { ...drop, title } })} />
        <Bilingual label={t("themeStudio.text")} value={drop.text}
          onChange={(text) => update({ drop: { ...drop, text } })} />
        <Bilingual label={isAr ? "نص الزر" : "CTA label"} value={drop.ctaLabel}
          onChange={(ctaLabel) => update({ drop: { ...drop, ctaLabel } })} />
        <FormField label={isAr ? "رابط الزر (https)" : "CTA URL (https)"} dir="ltr" value={drop.ctaUrl}
          error={drop.ctaUrl && !isLink(drop.ctaUrl) ? t("themeStudio.linkError") : undefined}
          onChange={(e) => update({ drop: { ...drop, ctaUrl: e.target.value } })} />
        <FormField label={isAr ? "تاريخ الانتهاء" : "Ends at"} dir="ltr" placeholder="2026-12-31T23:59:59Z" value={drop.endsAt}
          onChange={(e) => update({ drop: { ...drop, endsAt: e.target.value } })} />
      </fieldset>

      <fieldset className={group}>
        <legend className="px-1 font-bold">{isAr ? "البانرات المتعددة" : "Multi-size Banners"}</legend>
        {banners.map((item, idx) => (
          <div key={item.id} className="flex flex-col gap-2 rounded-md border border-line p-2">
            <label className="flex min-h-10 items-center gap-2 text-sm">
              <input type="checkbox" className="size-4" checked={item.enabled}
                onChange={(e) => update({ banners: banners.map((b, i) => (i === idx ? { ...b, enabled: e.target.checked } : b)) })} />
              {isAr ? `بانر ${idx + 1}` : `Banner ${idx + 1}`}
            </label>
            <Choice label={isAr ? "الحجم" : "Size"} value={item.size} choices={bannerSizes}
              onChange={(size) => update({ banners: banners.map((b, i) => (i === idx ? { ...b, size } : b)) })} />
            <Bilingual label={t("themeStudio.title")} value={item.title}
              onChange={(title) => update({ banners: banners.map((b, i) => (i === idx ? { ...b, title } : b)) })} />
            <Bilingual label={t("themeStudio.text")} value={item.text}
              onChange={(text) => update({ banners: banners.map((b, i) => (i === idx ? { ...b, text } : b)) })} />
            <FormField label={isAr ? "رابط الصورة (https)" : "Image URL (https)"} dir="ltr" value={item.image}
              onChange={(e) => update({ banners: banners.map((b, i) => (i === idx ? { ...b, image: e.target.value } : b)) })} />
            <FormField label={isAr ? "الرابط (https)" : "Link (https)"} dir="ltr" value={item.link}
              onChange={(e) => update({ banners: banners.map((b, i) => (i === idx ? { ...b, link: e.target.value } : b)) })} />
            <Button variant="secondary" onClick={() => update({ banners: banners.filter((_, i) => i !== idx) })}>
              {isAr ? "حذف البانر" : "Remove banner"}
            </Button>
          </div>
        ))}
        <Button variant="secondary" disabled={banners.length >= 8}
          onClick={() => update({
            banners: [...banners, { id: `b-${Date.now()}`, size: "md", title: { ar: "", en: "" }, text: { ar: "", en: "" }, image: "", link: "", enabled: true }],
          })}>
          {isAr ? "+ إضافة بانر" : "+ Add banner"}
        </Button>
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
        <FormField label={isAr ? "رابط يوتيوب" : "YouTube link"} dir="ltr" maxLength={TEXT_LIMIT} value={footer.youtube ?? ""}
          error={footer.youtube && !isLink(footer.youtube) ? t("themeStudio.linkError") : undefined}
          onChange={(event) => update({ footer: { ...footer, youtube: event.target.value } })} />
        <div className="border-t border-line pt-2">
          <p className="mb-2 text-sm font-bold">{isAr ? "روابط تواصل إضافية (صورة ورابط مخصص)" : "Custom social links"}</p>
          {socials.map((item, idx) => (
            <div key={item.id} className="mb-2 flex flex-col gap-2 rounded-md border border-line p-2">
              <label className="flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" className="size-4" checked={item.enabled}
                  onChange={(e) => update({ footer: { ...footer, socials: socials.map((s, i) => (i === idx ? { ...s, enabled: e.target.checked } : s)) } })} />
                {item.label || item.id}
              </label>
              <FormField label={isAr ? "الاسم" : "Label"} value={item.label}
                onChange={(e) => update({ footer: { ...footer, socials: socials.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)) } })} />
              <FormField label={isAr ? "الرابط (https)" : "URL (https)"} dir="ltr" value={item.url}
                onChange={(e) => update({ footer: { ...footer, socials: socials.map((s, i) => (i === idx ? { ...s, url: e.target.value } : s)) } })} />
              <FormField label={isAr ? "رابط الأيقونة (https)" : "Icon URL (https)"} dir="ltr" value={item.icon}
                onChange={(e) => update({ footer: { ...footer, socials: socials.map((s, i) => (i === idx ? { ...s, icon: e.target.value } : s)) } })} />
              <Button variant="secondary" onClick={() => update({ footer: { ...footer, socials: socials.filter((_, i) => i !== idx) } })}>
                {isAr ? "حذف الرابط" : "Remove link"}
              </Button>
            </div>
          ))}
          <Button variant="secondary" disabled={socials.length >= 10}
            onClick={() => update({
              footer: { ...footer, socials: [...socials, { id: `social-${Date.now()}`, label: "", url: "", icon: "", enabled: true }] },
            })}>
            {isAr ? "+ إضافة رابط سوشيال" : "+ Add social link"}
          </Button>
        </div>
        <div className="border-t border-line pt-2">
          <p className="mb-2 text-sm font-bold">{isAr ? "حقوق الملكية" : "Copyright"}</p>
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" checked={footer.showCopyright !== false}
              onChange={(e) => update({ footer: { ...footer, showCopyright: e.target.checked } })} />
            {isAr ? "إظهار حقوق الملكية في الفوتر" : "Show copyright in footer"}
          </label>
          <Bilingual
            label={isAr ? "نص حقوق الملكية (اختياري، الافتراضي: السنة + اسم المتجر)" : "Copyright text (optional)"}
            value={footer.copyright ?? { ar: "", en: "" }}
            onChange={(copyright) => update({ footer: { ...footer, copyright } })}
          />
        </div>
      </fieldset>
    </div>
  );
}
