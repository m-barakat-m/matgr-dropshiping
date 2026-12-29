/** ما تحتاجه القائمة من Product في docs/02 | Products */
export interface Product {
  id: string;
  name: Record<string, string>;
  basePrice: string;
  images: string[];
  variants: { stock: number }[];
  /** للمنتج بلا متغيرات، و null مع المتغيرات */
  stock: number | null;
}

export interface ProductRow {
  id: string;
  name: string;
  /** شكل التصنيفات غير محدد في العقود بعد، فلا يظهر إلا في العينة */
  category?: string;
  image?: string;
  price: number;
  /** null إن لم يرسله الخادم */
  stock: number | null;
}

export const toRow = (product: Product, locale: string): ProductRow => ({
  id: product.id,
  name: product.name[locale] ?? Object.values(product.name)[0] ?? "",
  image: product.images[0],
  price: Number(product.basePrice),
  stock: product.variants.length ? product.variants.reduce((sum, variant) => sum + variant.stock, 0) : product.stock,
});
