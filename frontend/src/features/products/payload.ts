import { buildVariants, parseValues, valueKey, type ProductOption } from "./variants";

export interface ProductDraft {
  names: Record<string, string>;
  base: string;
  stock: string;
  options: ProductOption[];
  byValue: Record<string, string>;
  byVariant: Record<string, string>;
  stockByVariant: Record<string, string>;
  categoryId?: string;
}

export interface ProductBody {
  name: Record<string, string>;
  basePrice: string;
  categoryIds?: string[];
  stock?: number;
  options?: { name: string; values: { value: string; price?: string }[] }[];
  variants?: { values: string[]; price?: string; stock: number }[];
}

/** حدود الخادم */
export const MAX_VARIANTS = 200;

/** مبلغ موجب بخانتين عشريتين على الأكثر */
export const isMoney = (input: string) => /^\d{1,9}(\.\d{1,2})?$/.test(input.trim()) && Number(input) > 0;
/** فارغ يعني صفراً */
export const isCount = (input: string) => /^\d{0,9}$/.test(input.trim());

export type DraftError = "optionName" | "price" | "stock" | "tooMany";

/** أول خطأ لا يظهر تحت حقل الاسم أو السعر الأساسي */
export function draftError(draft: ProductDraft): DraftError | undefined {
  const variants = buildVariants(draft.options);
  if (draft.options.some((option) => parseValues(option.values).length > 0 && !option.name.trim())) return "optionName";
  if (variants.length > MAX_VARIANTS) return "tooMany";
  const prices = [
    ...variants.flatMap((variant) => variant.keys.map((key) => draft.byValue[key])),
    ...variants.map((variant) => draft.byVariant[variant.label]),
  ];
  if (prices.some((price) => price?.trim() && !isMoney(price))) return "price";
  const stocks = variants.length ? variants.map((variant) => draft.stockByVariant[variant.label] ?? "") : [draft.stock];
  return stocks.every(isCount) ? undefined : "stock";
}

const optionalPrice = (input: string | undefined) => (input?.trim() ? { price: input.trim() } : {});

/** جسم POST /stores/:storeId/products حسب docs/02 | Products */
export function toProductBody(draft: ProductDraft): ProductBody {
  const name = Object.fromEntries(
    Object.entries(draft.names).map(([locale, value]) => [locale, value.trim()]).filter(([, value]) => value),
  );
  const basePrice = draft.base.trim();
  const options = draft.options.flatMap((option, index) => {
    const values = parseValues(option.values);
    return values.length === 0 ? [] : [{
      name: option.name.trim(),
      values: values.map((value) => ({ value, ...optionalPrice(draft.byValue[valueKey(index, value)]) })),
    }];
  });
  const common = { name, basePrice, ...(draft.categoryId ? { categoryIds: [draft.categoryId] } : {}) };
  if (options.length === 0) return { ...common, stock: Number(draft.stock) };

  const variants = buildVariants(draft.options).map((variant) => ({
    values: variant.keys.map((key) => key.slice(key.indexOf(":") + 1)),
    ...optionalPrice(draft.byVariant[variant.label]),
    stock: Number(draft.stockByVariant[variant.label] ?? ""),
  }));
  return { ...common, options, variants };
}
