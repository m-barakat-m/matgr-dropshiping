import { describe, expect, it } from "vitest";
import { arabicFonts, englishFonts } from "@/features/theme-config/fonts";
import { modes, parseConfig, sectionTypes, themeIds, weakPairs } from "@/features/theme-config/model";
import { preset } from "@/features/theme-config/presets";
import { toConfig } from "@/features/theme-config/storage";

describe("theme config", () => {
  it("offers ten fonts per language", () => {
    expect([arabicFonts.length, englishFonts.length]).toEqual([10, 10]);
  });

  it("ships presets that are readable in both modes", () => {
    for (const id of themeIds) {
      for (const mode of modes) expect([id, mode, weakPairs(preset(id).colors[mode])]).toEqual([id, mode, []]);
    }
  });

  it("keeps a valid config unchanged", () => {
    const config = preset("volt");
    expect(parseConfig(config, preset("volt"))).toEqual(config);
  });

  it("falls back per language when one font is invalid", () => {
    const base = preset("atelier");
    const parsed = parseConfig({ fonts: { ar: "Cairo", en: "Nope" } }, base);
    expect(parsed.fonts).toEqual({ ar: "Cairo", en: base.fonts.en });
  });

  it("rejects unsafe or unknown values", () => {
    const base = preset("bloom");
    const parsed = parseConfig({
      colors: { light: { primary: "red; background:url(x)" } },
      fonts: { ar: "Comic Sans", en: "Comic Sans" },
      sizes: { heading: "huge" },
      logo: "javascript:alert(1)",
      banner: { image: "data:text/html;base64,PHA+" },
      sections: [{ type: "banner", enabled: false }, { type: "script", enabled: true }],
    }, base);
    expect(parsed.colors.light.primary).toBe(base.colors.light.primary);
    expect([parsed.fonts, parsed.sizes]).toEqual([base.fonts, base.sizes]);
    expect([parsed.logo, parsed.banner.image]).toEqual(["", ""]);
    expect(parsed.sections.map((s) => s.type)).toEqual(["banner", "hero", "topProducts", "latestProducts"]);
    expect(toConfig("{broken")).toBeUndefined();
  });
});

describe("theme section order", () => {
  it("gives every theme all sections once, in its own order", () => {
    const orders = themeIds.map((id) => preset(id).sections.map((section) => section.type));
    for (const order of orders) expect([...order].sort()).toEqual([...sectionTypes].sort());
    expect(new Set(orders.map((order) => order.join())).size).toBe(themeIds.length);
  });
});
