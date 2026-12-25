import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** قرار صاحب المشروع: لا شرطة طويلة في أي نص */
const longDash = /[\u2013\u2014\u2015]/;

const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(folder, entry.name)) : [join(folder, entry.name)],
  );

describe("text style", () => {
  it("has no long dash in the interface code or translations", () => {
    const found = [...files("src"), ...files("../locales")]
      .filter((file) => /\.(tsx?|css|json)$/.test(file))
      .filter((file) => longDash.test(readFileSync(file, "utf8")));
    expect(found).toEqual([]);
  });
});
