import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Theme } from "./model";

const root = path.join(process.cwd(), "..", "themes");

/** كل مجلد داخل themes/ قالب */
export function loadThemes(): Theme[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      id: entry.name,
      tokens: JSON.parse(readFileSync(path.join(root, entry.name, "tokens.json"), "utf8")) as Theme["tokens"],
    }));
}
