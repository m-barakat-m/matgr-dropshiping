import { readFileSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { loadThemes } from "@/features/themes/themes.server";
import type { Layout } from "./ThemeFrame";

/** بيانات معاينة قالب. المعرف يطابق مجلداً موجوداً قبل استخدامه في المسار */
export function loadPreview(id: string, mode?: string) {
  const theme = loadThemes().find((item) => item.id === id);
  if (!theme) notFound();
  let layout: Layout;
  try {
    layout = JSON.parse(readFileSync(path.join(process.cwd(), "..", "themes", theme.id, "layout.json"), "utf8")) as Layout;
  } catch {
    notFound();
  }
  const base = `/theme-preview/${theme.id}`;
  return { subdomain: "demo", tokens: theme.tokens[mode === "dark" ? "dark" : "light"], layout, base, productBase: base };
}
