/** القواعد من Karem، ويتحقق منها الخادم أيضاً */
const RESERVED = ["www", "api", "admin", "app", "mail", "static", "cdn"];

export type SubdomainError = "format" | "reserved";

export function checkSubdomain(value: string): SubdomainError | undefined {
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(value)) return "format";
  return RESERVED.includes(value) ? "reserved" : undefined;
}
