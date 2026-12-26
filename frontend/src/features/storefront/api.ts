import { request } from "@/lib/api";

/** docs/02 | Shipping: price بقيمة null يعني أن المتجر لا يشحن إلى المحافظة */
export const getShippingPrice = (subdomain: string, governorateId: string) =>
  request<{ price: string } | null>(
    `/storefront/${encodeURIComponent(subdomain)}/shipping?governorateId=${encodeURIComponent(governorateId)}`,
  );
