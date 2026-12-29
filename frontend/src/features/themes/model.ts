export const modes = ["light", "dark"] as const;
export type Mode = (typeof modes)[number];

/** أسماء الـ tokens كما في docs/08-design-system.md دون البادئة --color- */
export type Tokens = Record<"bg" | "surface" | "text" | "text-muted" | "primary" | "on-primary" | "border", string>;

export interface Theme {
  id: string;
  tokens: Record<Mode, Tokens>;
}

/** الخطوط المعتمدة فقط، ولا خط حر من التاجر (docs/05-theme-system.md) */
export const fonts = ["Tahoma", "Noto Kufi Arabic"] as const;

export const cssVars = (tokens: Tokens): Record<string, string> =>
  Object.fromEntries(Object.entries(tokens).map(([name, value]) => [`--color-${name}`, value]));

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** نسبة التباين حسب WCAG للونين بصيغة #rrggbb */
export function contrast(a: string, b: string) {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** اللون الأساسي يُستخدم خلفيةً للأزرار ونصاً على خلفية الصفحة */
export const isReadable = (tokens: Tokens) =>
  contrast(tokens.primary, tokens["on-primary"]) >= 4.5 && contrast(tokens.primary, tokens.bg) >= 4.5;
