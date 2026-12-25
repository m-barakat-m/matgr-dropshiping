import { isValidSubdomain } from '../tenancy/subdomain.ts';

/** يقبل نطاق المنصة ونطاقات المتاجر عبر https فقط */
export function isAllowedOrigin(origin: string, platformDomain: string): boolean {
  if (origin === `https://${platformDomain}`) return true;
  const prefix = 'https://';
  const suffix = `.${platformDomain}`;
  if (!origin.startsWith(prefix) || !origin.endsWith(suffix)) return false;
  return isValidSubdomain(origin.slice(prefix.length, -suffix.length));
}
