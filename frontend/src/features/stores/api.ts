import { request } from "@/lib/api";

export interface NewStore {
  name: string;
  subdomain: string;
  defaultLocale: string;
  currency: string;
}

export async function isSubdomainAvailable(subdomain: string): Promise<boolean> {
  const query = new URLSearchParams({ subdomain });
  return (await request<{ available: boolean }>(`/stores/check-subdomain?${query}`)).available;
}

export const createStore = (store: NewStore) => request<unknown>("/stores", { method: "POST", body: store });
