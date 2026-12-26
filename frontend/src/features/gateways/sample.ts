/** المزودون لم يُعتمدوا بعد، والأسماء للعرض إلى أن تتوفر العقود */
export const providers = [
  { id: "paymob", name: "Paymob" },
  { id: "fawry", name: "Fawry" },
  { id: "kashier", name: "Kashier" },
] as const;

/** لا تُعاد المفاتيح من الخادم أبداً، فالعينة حالة فقط */
export const sampleGateways: Record<string, boolean> = { paymob: true };
