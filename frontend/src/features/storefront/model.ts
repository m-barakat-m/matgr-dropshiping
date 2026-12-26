/** شكل المنتج كما في docs/02 | Products، إلى أن تتوثق ردود واجهة المتجر */
export interface StoreProduct {
  slug: string;
  name: Record<string, string>;
  description: Record<string, string>;
  basePrice: string;
  options: { name: Record<string, string>; values: string[] }[];
  variants: { values: string[]; finalPrice: string; stock: number }[];
  /** للمنتج بلا متغيرات */
  stock: number | null;
}

export const localized = (text: Record<string, string>, locale: string) => text[locale] ?? Object.values(text)[0] ?? "";

export const findVariant = (product: StoreProduct, selection: string[]) =>
  product.variants.find((variant) => variant.values.every((value, index) => value === selection[index]));

/** أول توليفة متوفرة، وإلا الأولى */
export const initialSelection = (product: StoreProduct) =>
  (product.variants.find((variant) => variant.stock > 0) ?? product.variants[0])?.values ?? [];

export const totalStock = (product: StoreProduct) =>
  product.variants.length
    ? product.variants.reduce((sum, variant) => sum + variant.stock, 0)
    : (product.stock ?? 0);

/** أقل سعر، مع بيان إن كانت الأسعار مختلفة */
export function priceSummary(product: StoreProduct) {
  const prices = product.variants.length
    ? product.variants.map((variant) => Number(variant.finalPrice))
    : [Number(product.basePrice)];
  const min = Math.min(...prices);
  return { min, varies: prices.some((price) => price !== min) };
}
