import { toProductBody, type ProductBody, type ProductDraft } from "./payload";
import { valueKey } from "./variants";

/** ما تحتاجه شاشة التعديل من Product في docs/02 | Products */
export interface ProductDetails {
  id: string;
  name: Record<string, string>;
  basePrice: string;
  stock: number | null;
  images: string[];
  categoryIds: string[];
  options: { name: string; values: { value: string; price?: string }[] }[];
  variants: { values: string[]; price?: string; stock: number }[];
}

/** عدد حقول الخصائص في النموذج على الأقل */
const OPTION_FIELDS = 2;

export function draftOf(product?: ProductDetails): ProductDraft {
  const options = (product?.options ?? []).map((option) => ({
    name: option.name,
    values: option.values.map((item) => item.value).join("، "),
  }));
  while (options.length < OPTION_FIELDS) options.push({ name: "", values: "" });
  const byValue: Record<string, string> = {};
  product?.options.forEach((option, index) => option.values.forEach((item) => {
    if (item.price) byValue[valueKey(index, item.value)] = item.price;
  }));
  const variants = product?.variants ?? [];
  return {
    names: product?.name ?? {},
    base: product?.basePrice ?? "",
    stock: String(product?.stock ?? ""),
    options,
    byValue,
    byVariant: Object.fromEntries(variants.flatMap((v) => (v.price ? [[v.values.join(" / "), v.price]] : []))),
    stockByVariant: Object.fromEntries(variants.map((v) => [v.values.join(" / "), String(v.stock)])),
    categoryId: product?.categoryIds[0] ?? "",
  };
}

const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);

/**
 * ما تغير فقط. الخادم يعطي المتغيرات معرفات جديدة كلما أُرسلت،
 * فلا تُرسل إلا إذا تغيرت هي أو الخصائص.
 */
export function productChanges(before: ProductDraft, after: ProductDraft): Partial<ProductBody> {
  const old = toProductBody(before);
  const next = toProductBody(after);
  const changes: Partial<ProductBody> = {};
  if (differs(old.name, next.name)) changes.name = next.name;
  if (old.basePrice !== next.basePrice) changes.basePrice = next.basePrice;
  if (differs(old.categoryIds, next.categoryIds)) changes.categoryIds = next.categoryIds ?? [];
  if (differs([old.options, old.variants], [next.options, next.variants])) {
    changes.options = next.options ?? [];
    changes.variants = next.variants ?? [];
  }
  if (next.stock !== undefined && old.stock !== next.stock) changes.stock = next.stock;
  return changes;
}
