/** بيانات تجريبية ثابتة إلى أن يوفر الخادم سلاسل زمنية (REQUIREMENTS.md) */
import type { HourSource } from "./model";

export const sampleNow = new Date("2026-12-28T18:00:00Z");

/** رقم شبه عشوائي ثابت لكل ساعة */
const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

export const sampleHour: HourSource = (start) => {
  const hour = start.getUTCHours();
  const seed = Math.floor(start.getTime() / 3_600_000);
  // ذروة مسائية، ونمو بطيء عبر الأشهر
  const daily = hour >= 18 ? 1 : hour >= 10 ? 0.6 : 0.15;
  const growth = 1 + (start.getTime() - Date.UTC(2025, 0, 1)) / (900 * 86_400_000);
  const orders = Math.floor(noise(seed) * 2.4 * daily * growth);
  const delivered = Math.floor(orders * 0.8 + noise(seed + 1) * 0.5);
  return {
    orders,
    sales: orders * Math.round(320 + noise(seed + 2) * 480),
    delivered: Math.min(delivered, orders),
    returned: orders > delivered && noise(seed + 3) > 0.4 ? 1 : 0,
  };
};

export const statusShares = [
  { status: "delivered", share: 58 },
  { status: "shipped", share: 14 },
  { status: "confirmed", share: 10 },
  { status: "pending", share: 8 },
  { status: "returned", share: 6 },
  { status: "cancelled", share: 4 },
] as const;

export const productShares = [
  { name: { ar: "تيشيرت قطن", en: "Cotton T-shirt" }, share: 31 },
  { name: { ar: "حذاء رياضي", en: "Running shoes" }, share: 24 },
  { name: { ar: "حقيبة ظهر", en: "Backpack" }, share: 18 },
  { name: { ar: "ساعة يد", en: "Wrist watch" }, share: 15 },
  { name: { ar: "نظارة شمسية", en: "Sunglasses" }, share: 12 },
];

export const governorateShares = [
  { name: { ar: "القاهرة", en: "Cairo" }, share: 38 },
  { name: { ar: "الجيزة", en: "Giza" }, share: 22 },
  { name: { ar: "الإسكندرية", en: "Alexandria" }, share: 17 },
  { name: { ar: "الدقهلية", en: "Dakahlia" }, share: 12 },
  { name: { ar: "الشرقية", en: "Sharqia" }, share: 11 },
];

export const paymentShares = [
  { method: "cod", share: 68 },
  { method: "card", share: 21 },
  { method: "wallet", share: 11 },
] as const;

export const customerShares = [
  { kind: "new", share: 63 },
  { kind: "returning", share: 37 },
] as const;
