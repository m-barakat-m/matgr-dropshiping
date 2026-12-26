import { request } from "@/lib/api";

export interface Balance {
  balance: string | number;
  creditLimit: string | number;
  availableCredit: string | number;
  lockedOrders: number;
}

export const getBalance = () => request<Balance>("/wallet");
