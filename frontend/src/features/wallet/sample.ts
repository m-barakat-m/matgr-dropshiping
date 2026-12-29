import type { Topup, Transaction } from "./model";

/** بيانات تجريبية بشكل ردود /wallet */
export const wallet = { balance: -40, creditLimit: 100, availableCredit: 60, lockedOrders: 0 };

export const topups: Topup[] = [
  { id: "3", method: "instapay", amount: 200, status: "pending", createdAt: "2026-12-27T10:00:00Z" },
  { id: "2", method: "vodafone_cash", amount: 150, status: "approved", createdAt: "2026-12-20T10:00:00Z" },
  { id: "1", method: "vodafone_cash", amount: 50, status: "rejected", createdAt: "2026-12-11T10:00:00Z" },
];

export const transactions: Transaction[] = [
  { id: "t2", type: "topup", amount: 150, createdAt: "2026-12-20T12:00:00Z" },
  { id: "t1", type: "order_fee", amount: -3, createdAt: "2026-12-18T09:00:00Z" },
];
