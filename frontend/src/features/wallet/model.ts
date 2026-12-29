export const topupMethods = ["vodafone_cash", "instapay"] as const;
export type TopupMethod = (typeof topupMethods)[number];

export interface Topup {
  id: string;
  method: TopupMethod;
  amount: string | number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: string;
  amount: string | number;
  createdAt: string;
}

export interface TopupDraft {
  method: TopupMethod;
  amount: string;
  senderName: string;
  senderPhone: string;
}

export type TopupField = "amount" | "senderName" | "senderPhone";

/** نفس حدود الخادم، والتحقق الفعلي فيه */
export function invalidTopup({ amount, senderName, senderPhone }: TopupDraft): TopupField[] {
  const invalid: TopupField[] = [];
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(amount.trim()) || Number(amount) <= 0) invalid.push("amount");
  if (senderName.trim().length < 2 || senderName.trim().length > 100) invalid.push("senderName");
  if (senderPhone.trim().length < 8 || senderPhone.trim().length > 20) invalid.push("senderPhone");
  return invalid;
}
