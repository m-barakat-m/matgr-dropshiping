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

export const pricing = {
  freeOrdersPerMonth: "100",
  extraOrderPrice: "1",
  defaultCreditLimit: "100",
  unlimitedPriceUsd: "40",
  usdEgpRate: "50",
  referralPercent: "20",
};

/** حقول wallet_topup_requests */
export const topups = [
  { id: "t1", merchant: "Nile Trading", method: "vodafone_cash", amount: 500, senderName: "Ahmed Ali", senderPhone: "01000000001", receiptImageUrl: "", createdAt: "2026-12-26T10:00:00Z" },
  { id: "t2", merchant: "Delta Store", method: "instapay", amount: 200, senderName: "Mona Samir", senderPhone: "01100000002", receiptImageUrl: "", createdAt: "2026-12-27T09:30:00Z" },
];
