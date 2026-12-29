"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseConfig, themeIds, type ThemeConfig, type ThemeId } from "./model";
import { defaultThemeId, preset } from "./presets";

/**
 * نسخة القالب في المتصفح: مصدر المعاينة، وتُملأ من الخادم حين تتوفر مساراته.
 */
export type Slot = "draft" | "published";

const EVENT = "matgr-theme";
const keyOf = (subdomain: string, slot: Slot) => `matgr.theme.${slot}.${subdomain}`;
/** بديل حين يمنع المتصفح التخزين، فيبقى قالب الخادم ظاهراً */
const memory = new Map<string, string>();

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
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
  const key = keyOf(subdomain, slot);
  const raw = config ? JSON.stringify(config) : "";
  memory.set(key, raw);
  let stored = true;
  try {
    if (raw) window.localStorage.setItem(key, raw);
    else window.localStorage.removeItem(key);
  } catch {
    stored = false;
  }
  window.dispatchEvent(new Event(EVENT));
  return stored;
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

const nameKey = (subdomain: string) => `matgr.store.name.${subdomain}`;

export function saveStoreName(subdomain: string, name: string) {
  memory.set(nameKey(subdomain), name);
  try {
    window.localStorage.setItem(nameKey(subdomain), name);
  } catch {
    // تكفي نسخة الذاكرة
  }
  window.dispatchEvent(new Event(EVENT));
}

/** اسم المتجر كما يعلنه الخادم، وإلا عنوانه */
export function usePublicName(subdomain: string) {
  return useSyncExternalStore(subscribe, () => read(nameKey(subdomain)), () => "") || subdomain;
}
