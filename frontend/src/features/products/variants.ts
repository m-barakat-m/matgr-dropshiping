export interface ProductOption {
  name: string;
  /** قيم مفصولة بفاصلة عربية أو لاتينية */
  values: string;
}

export function parseValues(values: string): string[] {
  return [...new Set(values.split(/[,،]/).map((value) => value.trim()).filter(Boolean))];
}

export interface Variant {
  label: string;
  keys: string[];
}

/** كل التوليفات الممكنة، مثل: S / أحمر */
export function buildVariants(options: ProductOption[]): Variant[] {
  const lists = options
    .map((option, index) => parseValues(option.values).map((value) => ({ value, key: valueKey(index, value) })))
    .filter((list) => list.length > 0);
  if (lists.length === 0) return [];
  return lists
    .reduce<{ value: string; key: string }[][]>(
      (rows, list) => rows.flatMap((row) => list.map((item) => [...row, item])),
      [[]],
    )
    .map((row) => ({ label: row.map((item) => item.value).join(" / "), keys: row.map((item) => item.key) }));
}

export interface PriceRules {
  base: string;
  /** سعر اختياري لقيمة خيار، مثل كل مقاس XL */
  byValue: Record<string, string>;
  /** سعر اختياري لتوليفة محددة، مثل XL / أحمر */
  byVariant: Record<string, string>;
}

export const valueKey = (optionIndex: number, value: string) => `${optionIndex}:${value}`;

function toPrice(input: string | undefined): number | undefined {
  if (!input?.trim()) return undefined;
  const price = Number(input);
  return Number.isFinite(price) && price >= 0 ? price : undefined;
}

/**
 * الأولوية: سعر التوليفة، ثم أعلى سعر بين قيمها المميزة، ثم سعر المنتج الافتراضي.
 * على الخادم تطبيق القاعدة نفسها.
 */
export function resolvePrice(variant: Variant, rules: PriceRules): number | undefined {
  const own = toPrice(rules.byVariant[variant.label]);
  if (own !== undefined) return own;
  const special = variant.keys.map((key) => toPrice(rules.byValue[key])).filter((price) => price !== undefined);
  return special.length > 0 ? Math.max(...special) : toPrice(rules.base);
}
