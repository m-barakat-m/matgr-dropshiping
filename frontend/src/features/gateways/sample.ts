import type { Gateway } from "./api";

/** available: يقبله الخادم حالياً. Kashier ينتظر قرار العقد (REQUIREMENTS.md البند 6) */
export const providers = [
  { id: "paymob", name: "Paymob", available: true },
  { id: "fawry", name: "Fawry", available: true },
  { id: "kashier", name: "Kashier", available: false },
] as const;

/** حدود الخادم لطول المفتاح */
export const KEY_MIN = 8;
export const KEY_MAX = 500;

export const sampleGateways: Gateway[] = [{ id: "g1", provider: "paymob", isActive: true }];
