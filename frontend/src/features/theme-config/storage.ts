"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseConfig, themeIds, type ThemeConfig, type ThemeId } from "./model";
import { defaultThemeId, preset } from "./presets";

/**
 * حفظ مؤقت في المتصفح إلى أن يوفر الخادم مساري المسودة والنشر (REQUIREMENTS.md البند 10).
 * لا يراه عملاء المتجر على أجهزتهم.
 */
export type Slot = "draft" | "published";

const EVENT = "matgr-theme";
const keyOf = (subdomain: string, slot: Slot) => `matgr.theme.${slot}.${subdomain}`;

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function toConfig(raw: string): ThemeConfig | undefined {
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw) as { themeId?: unknown };
    const id = themeIds.includes(value.themeId as ThemeId) ? (value.themeId as ThemeId) : defaultThemeId;
    return parseConfig(value, preset(id));
  } catch {
    return undefined;
  }
}

/** ترجع false إن رفض المتصفح الحفظ (امتلاء أو منع التخزين) */
export function saveConfig(subdomain: string, slot: Slot, config: ThemeConfig | undefined): boolean {
  try {
    if (config) window.localStorage.setItem(keyOf(subdomain, slot), JSON.stringify(config));
    else window.localStorage.removeItem(keyOf(subdomain, slot));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

/** حدث storage يصل من الإطارات والألسنة الأخرى، والحدث الخاص من الصفحة نفسها */
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(EVENT, listener);
  };
}

/** undefined حين لا يوجد محفوظ، وكذلك أثناء العرض على الخادم */
export function useStoredConfig(subdomain: string, slot: Slot): ThemeConfig | undefined {
  const raw = useSyncExternalStore(subscribe, () => read(keyOf(subdomain, slot)), () => "");
  return useMemo(() => toConfig(raw), [raw]);
}
