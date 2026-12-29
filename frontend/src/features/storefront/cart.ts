import { findVariant, type StoreProduct } from "./model";

/** السعر لا يُحفظ: يُقرأ دائماً من المنتج */
export interface CartLine {
  slug: string;
  values: string[];
  quantity: number;
}

const sameItem = (a: CartLine, b: Pick<CartLine, "slug" | "values">) =>
  a.slug === b.slug && a.values.length === b.values.length && a.values.every((value, i) => value === b.values[i]);

export const stockOf = (product: StoreProduct, values: string[]) =>
  product.variants.length ? (findVariant(product, values)?.stock ?? 0) : (product.stock ?? 0);

export const quantityOf = (lines: CartLine[], slug: string, values: string[]) =>
  lines.find((line) => sameItem(line, { slug, values }))?.quantity ?? 0;

/** يضبط الكمية، والصفر يحذف السطر */
export function setQuantity(lines: CartLine[], item: Pick<CartLine, "slug" | "values">, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((line) => !sameItem(line, item));
  const next = { slug: item.slug, values: item.values, quantity };
  return lines.some((line) => sameItem(line, item))
    ? lines.map((line) => (sameItem(line, item) ? next : line))
    : [...lines, next];
}

export const itemCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

/** يتجاهل ما لم يعد موجوداً، ولا تتجاوز الكمية المخزون */
export function cartRows(lines: CartLine[], products: StoreProduct[]) {
  return lines.flatMap((line) => {
    const product = products.find((item) => item.slug === line.slug);
    if (!product || (product.variants.length > 0 && !findVariant(product, line.values))) return [];
    const stock = stockOf(product, line.values);
    const price = Number(findVariant(product, line.values)?.finalPrice ?? product.basePrice);
    const quantity = Math.min(line.quantity, stock);
    return [{ line, product, stock, price, quantity, total: price * quantity }];
  });
}

/** المحفوظ في المتصفح قد يكون تالفاً */
export function parseCart(raw: string | null): CartLine[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((line): line is CartLine =>
      typeof line?.slug === "string" && Array.isArray(line.values)
      && line.values.every((value: unknown) => typeof value === "string")
      && Number.isInteger(line.quantity) && line.quantity > 0);
  } catch {
    return [];
  }
}

/** أسطر الطلب بمعرفات الخادم، دون ما نفدت كميته */
export const orderItems = (rows: ReturnType<typeof cartRows>) =>
  rows.filter((row) => row.quantity > 0).map(({ line, product, quantity }) => ({
    productId: product.id,
    variantId: findVariant(product, line.values)?.id,
    quantity,
  }));
