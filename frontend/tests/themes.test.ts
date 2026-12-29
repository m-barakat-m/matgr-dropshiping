import { describe, expect, it } from "vitest";
import { contrast, isReadable } from "@/features/themes/model";
import { loadThemes } from "@/features/themes/themes.server";

describe("themes", () => {
  it("computes contrast", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  });

  it("ships readable presets in both modes", () => {
    const themes = loadThemes();
    expect(themes).toHaveLength(2);
    for (const theme of themes) expect([isReadable(theme.tokens.light), isReadable(theme.tokens.dark)]).toEqual([true, true]);
  });
});
