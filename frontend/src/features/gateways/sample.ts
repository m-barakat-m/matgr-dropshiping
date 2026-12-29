import type { Gateway } from "./api";

export const providers = [
  { id: "paymob", name: "Paymob" },
  { id: "fawry", name: "Fawry" },
  { id: "kashier", name: "Kashier" },
] as const;

/** حدود الخادم لطول المفتاح */
export const KEY_MIN = 8;
export const KEY_MAX = 500;

export const sampleGateways: Gateway[] = [{ id: "g1", provider: "paymob", isActive: true }];
