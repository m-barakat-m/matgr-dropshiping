"use client";

import { useSearchParams } from "next/navigation";
import { modes, themeIds, type Mode, type ThemeConfig, type ThemeId } from "@/features/theme-config/model";
import { defaultThemeId, preset } from "@/features/theme-config/presets";
import { useStoredConfig } from "@/features/theme-config/storage";
import { usePreferences } from "@/widgets/preferences-context";

/**
 * إعداد المتجر المعروض: المنشور، أو المسودة (?preview=draft)، أو قالب جاهز (?preview=volt).
 * query يُضاف إلى روابط المتجر حتى تستمر المعاينة أثناء التنقل.
 */
export function useStoreTheme(subdomain: string): { config: ThemeConfig; mode: Mode; preview: boolean; query: string } {
  const params = useSearchParams();
  const requested = params.get("preview");
  const forced = params.get("mode");
  const preferred = usePreferences().mode;
  const published = useStoredConfig(subdomain, "published");
  const draft = useStoredConfig(subdomain, "draft");

  const base = published ?? preset(defaultThemeId);
  const config = requested === "draft" ? (draft ?? base)
    : themeIds.includes(requested as ThemeId) ? preset(requested as ThemeId)
    : base;
  const mode = modes.includes(forced as Mode) ? (forced as Mode) : preferred;
  const query = params.toString();
  return { config, mode, preview: requested !== null, query: query && `?${query}` };
}
