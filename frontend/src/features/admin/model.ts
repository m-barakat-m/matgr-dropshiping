/** قيمة غير سالبة بحد أقصى منزلتين عشريتين */
export const isCreditLimit = (value: string) => /^\d{1,9}(\.\d{1,2})?$/.test(value.trim());

/** أعمدة pricing_rules و plans. أسماء الحقول مقترحة إلى أن يوثق Mohamed مسار /admin/pricing */
export const pricingFields = [
  "freeOrdersPerMonth",
  "extraOrderPrice",
  "defaultCreditLimit",
  "unlimitedPriceUsd",
  "usdEgpRate",
  "referralPercent",
] as const;

export type PricingField = (typeof pricingFields)[number];
export type PricingDraft = Record<PricingField, string>;

const decimal = (value: string, places: number) => new RegExp(`^\\d{1,9}(\\.\\d{1,${places}})?$`).test(value.trim());

const rules: Record<PricingField, (value: string) => boolean> = {
  freeOrdersPerMonth: (value) => /^\d{1,7}$/.test(value.trim()),
  extraOrderPrice: (value) => decimal(value, 2),
  defaultCreditLimit: isCreditLimit,
  unlimitedPriceUsd: (value) => decimal(value, 2) && Number(value) > 0,
  usdEgpRate: (value) => decimal(value, 4) && Number(value) > 0,
  referralPercent: (value) => decimal(value, 2) && Number(value) <= 100,
};

export const invalidPricing = (draft: PricingDraft) => pricingFields.filter((field) => !rules[field](draft[field]));

/** لا يُفتح رابط إيصال إلا إذا كان https */
export const safeReceipt = (url: string) => (url.startsWith("https://") ? url : undefined);
