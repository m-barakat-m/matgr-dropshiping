export const localeTag = (language: string) => `${language}-u-nu-latn`;

export function formatMoney(value: string | number, language: string, currency = "EGP"): string {
  return new Intl.NumberFormat(localeTag(language), { style: "currency", currency }).format(Number(value));
}

export function formatCount(value: number, language: string): string {
  return new Intl.NumberFormat(localeTag(language)).format(value);
}

export function formatPercent(value: number, language: string): string {
  return new Intl.NumberFormat(localeTag(language), { style: "percent", maximumFractionDigits: 1 }).format(value);
}

export function formatDateTime(value: string, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function formatDate(value: string, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { dateStyle: "medium", timeZone: "Africa/Cairo" }).format(
    new Date(value),
  );
}
