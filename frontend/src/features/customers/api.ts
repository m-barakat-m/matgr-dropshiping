import { request } from "@/lib/api";
import type { StoreCustomer } from "./model";

/** أقصى limit في العقود */
export const PAGE_LIMIT = 100;

export const listCustomers = (storeId: string) =>
  request<StoreCustomer[]>(`/stores/${storeId}/customers?limit=${PAGE_LIMIT}&sort=-lastOrderAt`);
