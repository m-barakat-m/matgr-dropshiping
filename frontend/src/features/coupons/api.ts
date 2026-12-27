import { request } from "@/lib/api";
import type { Coupon, CouponBody } from "./model";

const base = (storeId: string) => `/stores/${storeId}/coupons`;

export const listCoupons = (storeId: string) => request<Coupon[]>(base(storeId));
export const createCoupon = (storeId: string, body: CouponBody) =>
  request<Coupon>(base(storeId), { method: "POST", body });
export const setCouponActive = (storeId: string, couponId: string, isActive: boolean) =>
  request<Coupon>(`${base(storeId)}/${couponId}`, { method: "PATCH", body: { isActive } });
export const removeCoupon = (storeId: string, couponId: string) =>
  request<void>(`${base(storeId)}/${couponId}`, { method: "DELETE" });
