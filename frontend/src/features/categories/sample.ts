import type { Category } from "./model";

/** بيانات تجريبية إلى أن تتوفر عقود التصنيفات */
export const sampleCategories: Category[] = [
  { id: "clothes", parentId: null, name: { ar: "ملابس", en: "Clothes" }, sortOrder: 1 },
  { id: "shirts", parentId: "clothes", name: { ar: "قمصان", en: "Shirts" }, sortOrder: 1 },
  { id: "shoes", parentId: null, name: { ar: "أحذية", en: "Shoes" }, sortOrder: 2 },
];
