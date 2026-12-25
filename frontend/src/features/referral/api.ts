import { request } from "@/lib/api";

export interface Commission {
  amount: string | number;
  createdAt: string;
  paidAt: string | null;
}

export interface Referral {
  code: string;
  url: string;
  commissions: Commission[];
}

export async function getReferral(): Promise<Referral> {
  const [link, commissions] = await Promise.all([
    request<{ code: string; url: string }>("/referral"),
    request<Commission[]>("/referral/commissions"),
  ]);
  return { ...link, commissions };
}
