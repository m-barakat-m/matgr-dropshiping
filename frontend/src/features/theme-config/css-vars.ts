import { colorKeys, sizeScale, typeRoles, type Mode, type ThemeConfig } from "./model";

const radius: Record<ThemeConfig["corners"], string> = { none: "0px", soft: "0.5rem", round: "1.25rem" };

/** متغيرات الإعداد للوضع الحالي: ألوان الواجهة العامة، وألوان وخطوط المتجر */
export function themeVars(config: ThemeConfig, mode: Mode, locale = "ar"): Record<string, string> {
  const palette = config.colors[mode];
  const vars: Record<string, string> = {
    "--color-bg": palette.background,
    "--color-surface": palette.cardBg,
    "--color-text": palette.text,
    "--color-text-muted": palette.mutedText,
    "--color-primary": palette.primary,
    "--color-on-primary": palette.onPrimary,
    "--color-border": palette.border,
    "--store-radius": radius[config.corners],
  };
  for (const key of colorKeys) vars[`--store-${key}`] = palette[key];
  // خط لغة العرض أولا، والخط الآخر احتياطي للحروف التي لا يغطيها الأول
  const [first, second] = locale.startsWith("ar") ? [config.fonts.ar, config.fonts.en] : [config.fonts.en, config.fonts.ar];
  vars["--store-font"] = `"${first}", "${second}", Tahoma, "Noto Sans Arabic", sans-serif`;
  for (const role of typeRoles) vars[`--store-${role}-scale`] = String(sizeScale[config.sizes[role]]);
  return vars;
}
