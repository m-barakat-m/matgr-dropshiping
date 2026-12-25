import { request } from "@/lib/api";
import type { Shipping, ZoneBody } from "./model";

const base = (storeId: string) => `/stores/${storeId}/shipping`;

export const getShipping = (storeId: string) => request<Shipping>(base(storeId));
export const setCountryPrice = (storeId: string, countryId: string, price: string) =>
  request<void>(`${base(storeId)}/countries/${countryId}`, { method: "PUT", body: { price } });
export const removeCountry = (storeId: string, countryId: string) =>
  request<void>(`${base(storeId)}/countries/${countryId}`, { method: "DELETE" });
export const createZone = (storeId: string, body: ZoneBody) =>
  request<void>(`${base(storeId)}/zones`, { method: "POST", body });
export const updateZone = (storeId: string, zoneId: string, body: ZoneBody) =>
  request<void>(`${base(storeId)}/zones/${zoneId}`, { method: "PATCH", body });
export const removeZone = (storeId: string, zoneId: string) =>
  request<void>(`${base(storeId)}/zones/${zoneId}`, { method: "DELETE" });
