import { describe, expect, it } from "vitest";
import { loadLocales } from "@/i18n/locales.server";

const plural = /_(zero|one|two|few|many|other)$/;

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix.replace(plural, "")];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

describe("locales", () => {
  it("all languages define the same keys", () => {
    const [first, ...rest] = loadLocales().map((locale) => new Set(keys(locale.translation)));
    expect(rest.length).toBeGreaterThan(0);
    for (const other of rest) expect(other).toEqual(first);
  });
});
