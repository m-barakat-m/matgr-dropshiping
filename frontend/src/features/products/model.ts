/** ما تحتاجه القائمة من Product في docs/02 | Products */
export interface Product {
  id: string;
  name: Record<string, string>;
  basePrice: string;
  variants: { stock: number }[];
}

export interface ProductRow {
  id: string;
  name: string;
  /** شكل التصنيفات غير محدد في العقود بعد، فلا يظهر إلا في العينة */
  category?: string;
  price: number;
  /** null لمنتج بلا متغيرات */
  stock: number | null;
}

export const toRow = (product: Product, locale: string): ProductRow => ({
  id: product.id,
  name: product.name[locale] ?? Object.values(product.name)[0] ?? "",
  price: Number(product.basePrice),
  stock: product.variants.length ? product.variants.reduce((sum, variant) => sum + variant.stock, 0) : null,
});
