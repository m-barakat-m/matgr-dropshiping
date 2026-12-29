"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getPublicTheme, getTheme } from "./api";
import { saveConfig, saveStoreName, toConfig } from "./storage";

const fromServer = (value: unknown) => (value ? toConfig(JSON.stringify(value)) : undefined);

/** local: وضع المعاينة أو خادم بلا مسارات القوالب، فيبقى الحفظ في المتصفح */
export type ThemeSource = { status: "local" | "loading" | "error" } | { status: "server"; draft: string };

/** يملأ خانتي المسودة والمنشور من الخادم، فتعمل المعاينة وباقي الشاشات على نفس المصدر */
export function useServerTheme(storeId: string | undefined, subdomain: string): ThemeSource {
  const [result, setResult] = useState<ThemeSource>({ status: "loading" });

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    getTheme(storeId)
      .then((theme) => {
        if (!active) return;
        const published = fromServer(theme.published);
        const draft = fromServer(theme.draft) ?? published;
        saveConfig(subdomain, "published", published);
        saveConfig(subdomain, "draft", draft);
        setResult({ status: "server", draft: draft ? JSON.stringify(draft) : "" });
      })
      .catch((error: unknown) => {
        if (active) setResult({ status: error instanceof ApiError && error.code === "NOT_FOUND" ? "local" : "error" });
      });
    return () => {
      active = false;
    };
  }, [storeId, subdomain]);

  return storeId ? result : { status: "local" };
}

/** للزائر: ينسخ القالب المنشور. ترجع false حتى يصل الرد، فلا يومض القالب الافتراضي */
export function usePublicTheme(subdomain: string, enabled: boolean) {
  const [loaded, setLoaded] = useState<string>();

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    getPublicTheme(subdomain)
      .then(({ name, theme }) => {
        saveConfig(subdomain, "published", fromServer(theme));
        if (name) saveStoreName(subdomain, name);
      })
      // تعذر القراءة لا يوقف المتجر
      .catch(() => {})
      .finally(() => active && setLoaded(subdomain));
    return () => {
      active = false;
    };
  }, [subdomain, enabled]);

  return !enabled || loaded === subdomain;
}
