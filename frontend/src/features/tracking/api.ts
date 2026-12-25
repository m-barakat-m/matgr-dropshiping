import { request } from "@/lib/api";
import type { OrderStatus } from "@/features/orders/model";

/** حسب docs/02 | POST /storefront/:subdomain/orders/track */
export interface Step {
  status: OrderStatus;
  at: string | null;
  state: "done" | "current" | "upcoming";
}

export interface Tracking {
  number: number;
  status: OrderStatus;
  total: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  steps: Step[];
}

export const trackOrder = (subdomain: string, number: number, phone: string) =>
  request<Tracking>(`/storefront/${encodeURIComponent(subdomain)}/orders/track`, { method: "POST", body: { number, phone } });
