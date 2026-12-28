/** شكل المنتج في الواجهة */
export interface StoreProduct {
  id: string;
  slug: string;
  currency: string;
  /** روابط صور المنتج، الأولى هي الرئيسية */
  images?: string[];
  name: Record<string, string>;
  description: Record<string, string>;
  basePrice: string;
  options: { name: Record<string, string>; values: string[] }[];
  variants: { id: string; values: string[]; finalPrice: string; stock: number }[];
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

/** رد المتجر حسب docs/02: اسم الخاصية نص، وقيمها كائنات */
export type ServerProduct = Omit<StoreProduct, "options"> & { options: { name: string; values: { value: string }[] }[] };

export const fromServer = (product: ServerProduct): StoreProduct => ({
  ...product,
  options: product.options.map((option) => ({ name: { ar: option.name }, values: option.values.map((item) => item.value) })),
});
