import type { StoreProduct } from "./model";

/** بيانات تجريبية إلى أن تتوفر عقود منتجات المتجر */
export const sampleProducts: StoreProduct[] = [
  {
    slug: "cotton-t-shirt",
    name: { ar: "تيشيرت قطن", en: "Cotton T-Shirt" },
    description: { ar: "قطن ناعم للاستخدام اليومي", en: "Soft cotton for everyday wear" },
    basePrice: "250.00",
    options: [
      { name: { ar: "المقاس", en: "Size" }, values: ["M", "L", "XL"] },
      { name: { ar: "اللون", en: "Color" }, values: ["Black", "White"] },
    ],
    variants: [
      { values: ["M", "Black"], finalPrice: "250.00", stock: 12 },
      { values: ["M", "White"], finalPrice: "250.00", stock: 0 },
      { values: ["L", "Black"], finalPrice: "250.00", stock: 7 },
      { values: ["L", "White"], finalPrice: "250.00", stock: 4 },
      { values: ["XL", "Black"], finalPrice: "290.00", stock: 3 },
      { values: ["XL", "White"], finalPrice: "290.00", stock: 0 },
    ],
    stock: null,
  },
  {
    slug: "leather-wallet",
    name: { ar: "محفظة جلد", en: "Leather Wallet" },
    description: { ar: "جلد طبيعي بجيوب للبطاقات", en: "Genuine leather with card slots" },
    basePrice: "320.00",
    options: [],
    variants: [],
    stock: 3,
  },
  {
    slug: "running-shoes",
    name: { ar: "حذاء رياضي", en: "Running Shoes" },
    description: { ar: "خفيف ومريح للجري", en: "Light and comfortable for running" },
    basePrice: "1150.00",
    options: [],
    variants: [],
    stock: 0,
  },
];

export const sampleCurrency = "EGP";
