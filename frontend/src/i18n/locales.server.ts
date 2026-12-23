import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Locale, Translation } from "./types";

const root = path.join(process.cwd(), "..", "locales");

/** كل مجلد داخل locales/ لغة، فإضافة لغة لا تحتاج تعديل الكود */
export function loadLocales(): Locale[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const file = path.join(root, entry.name, "translation.json");
      const translation = JSON.parse(readFileSync(file, "utf8")) as Translation;
      return { code: entry.name, ...translation._meta, translation };
    });
}
