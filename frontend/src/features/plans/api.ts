import { request } from "@/lib/api";

export interface Plan {
  key: string;
  priceUsd: string | number | null;
  priceEgp: string | number | null;
}

export interface Subscription {
  planKey: string;
  endsAt: string;
}

export interface Account {
  plans: Plan[];
  subscription: Subscription | null;
}

export async function getAccount(): Promise<Account> {
  const [plans, subscription] = await Promise.all([
    request<Plan[]>("/plans"),
    request<Subscription | null>("/subscription"),
  ]);
  return { plans, subscription };
}

export const subscribe = () => request<void>("/subscription", { method: "POST", body: { planKey: "unlimited" } });
