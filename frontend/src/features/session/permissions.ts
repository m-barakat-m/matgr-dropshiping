export interface Membership {
  id: string;
  name: string;
  subdomain: string;
  roles: string[];
  permissions: string[];
}

/** لإخفاء العناصر فقط، والتحقق الفعلي في الخادم */
export function can(permissions: readonly string[] | undefined, required: string): boolean {
  // undefined: وضع المعاينة دون خادم
  return permissions === undefined || permissions.includes(required);
}
