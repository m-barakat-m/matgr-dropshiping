import type { Gateway, Provider, ProviderField } from "./api";

/** أسماء تجارية لا تُترجم */
export const providerNames: Record<string, string> = { paymob: "Paymob", kashier: "Kashier", fawry: "Fawry" };

/** دولة المتجر في المرحلة الحالية */
export const STORE_COUNTRY = "EG";

export const FIELD_MAX = 500;

const field = (key: string, secret: boolean, required = true): ProviderField => ({ key, secret, required });

export const sampleProviders: Provider[] = [
  { id: "paymob", countries: ["EG"], fields: [field("secretKey", true), field("publicKey", false), field("apiKey", true),
    field("hmacSecret", true), field("integrationIdCard", false), field("integrationIdWallet", false, false)] },
  { id: "kashier", countries: ["EG"], fields: [field("merchantId", false), field("paymentApiKey", true), field("secretKey", true)] },
  { id: "fawry", countries: ["EG"], fields: [field("merchantCode", false), field("securityKey", true)] },
];

export const sampleGateways: Gateway[] = [
  {
    id: "g1", provider: "paymob", mode: "live", isActive: true, verifiedAt: "2026-12-20T10:00:00Z",
    webhookUrl: "http://localhost:4000/v1/webhooks/payment/s1/paymob",
  },
];
