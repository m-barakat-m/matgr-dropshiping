/** بيانات تجريبية بشكل رد GET /wallet في العقود */
export const wallet = { balance: -40, creditLimit: 100, availableCredit: 60, lockedOrders: 0 };

export const topups = [
  { id: "3", method: "instapay", amount: 200, status: "pending" },
  { id: "2", method: "vodafone_cash", amount: 150, status: "approved" },
  { id: "1", method: "vodafone_cash", amount: 50, status: "rejected" },
] as const;
