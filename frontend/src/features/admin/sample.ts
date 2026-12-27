/** بيانات تجريبية إلى أن يتوفر دخول الأدمن وعقود /admin */
export const merchants = [
  { id: "m1", name: "Nile Trading", email: "owner@nile.test", stores: 2, creditLimit: 100 },
  { id: "m2", name: "Delta Store", email: "owner@delta.test", stores: 1, creditLimit: 0 },
];

export const stores = [
  { id: "s1", name: "Nile Shop", subdomain: "nile", merchant: "Nile Trading", status: "active" },
  { id: "s2", name: "Nile Kids", subdomain: "nile-kids", merchant: "Nile Trading", status: "suspended" },
  { id: "s3", name: "Delta", subdomain: "delta", merchant: "Delta Store", status: "active" },
] as const;
