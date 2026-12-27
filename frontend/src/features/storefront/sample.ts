import type { StoreProduct } from "./model";

/** بيانات تجريبية لوضع المعاينة دون خادم */
export const sampleProducts: StoreProduct[] = [
  {
    id: "p1",
    slug: "cotton-t-shirt",
    currency: "EGP",
    name: { ar: "تيشيرت قطن", en: "Cotton T-Shirt" },
    description: { ar: "قطن ناعم للاستخدام اليومي", en: "Soft cotton for everyday wear" },
    basePrice: "250.00",
    options: [
      { name: { ar: "المقاس", en: "Size" }, values: ["M", "L", "XL"] },
      { name: { ar: "اللون", en: "Color" }, values: ["Black", "White"] },
    ],
    variants: [
      { id: "v1", values: ["M", "Black"], finalPrice: "250.00", stock: 12 },
      { id: "v2", values: ["M", "White"], finalPrice: "250.00", stock: 0 },
      { id: "v3", values: ["L", "Black"], finalPrice: "250.00", stock: 7 },
      { id: "v4", values: ["L", "White"], finalPrice: "250.00", stock: 4 },
      { id: "v5", values: ["XL", "Black"], finalPrice: "290.00", stock: 3 },
      { id: "v6", values: ["XL", "White"], finalPrice: "290.00", stock: 0 },
    ],
    stock: null,
  },
  {
    id: "p2",
    slug: "leather-wallet",
    currency: "EGP",
    name: { ar: "محفظة جلد", en: "Leather Wallet" },
    description: { ar: "جلد طبيعي بجيوب للبطاقات", en: "Genuine leather with card slots" },
    basePrice: "320.00",
    options: [],
    variants: [],
    stock: 3,
  },
  {
    id: "p3",
    slug: "running-shoes",
    currency: "EGP",
    name: { ar: "حذاء رياضي", en: "Running Shoes" },
    description: { ar: "خفيف ومريح للجري", en: "Light and comfortable for running" },
    basePrice: "1150.00",
    options: [],
    variants: [],
    stock: 0,
  },
];

export const sampleCurrency = "EGP";
