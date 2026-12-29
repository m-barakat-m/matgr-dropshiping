import type { Category } from "./model";

/** بيانات تجريبية لوضع المعاينة دون خادم */
export const sampleCategories: Category[] = [
  { id: "clothes", slug: "clothes", parentId: null, name: { ar: "ملابس", en: "Clothes" }, sortOrder: 1 },
  { id: "shirts", slug: "shirts", parentId: "clothes", name: { ar: "قمصان", en: "Shirts" }, sortOrder: 1 },
  { id: "shoes", slug: "shoes", parentId: null, name: { ar: "أحذية", en: "Shoes" }, sortOrder: 2 },
];
