import { describe, expect, it } from "vitest";
import { contrast, isReadable } from "@/features/themes/model";
import { loadThemes } from "@/features/themes/themes.server";

describe("themes", () => {
  it("computes contrast", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  });

  it("ships readable presets in both modes", () => {
    const themes = loadThemes();
    expect(themes.map((theme) => theme.id).sort()).toEqual(["atelier", "bloom", "lumina", "nexus", "theme-1", "theme-2", "volt"]);
    for (const theme of themes) expect([isReadable(theme.tokens.light), isReadable(theme.tokens.dark)]).toEqual([true, true]);
  });
});
