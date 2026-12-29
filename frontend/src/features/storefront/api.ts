import { customerApi } from "@/features/customer/api";
import { ApiError, request } from "@/lib/api";
import { fromServer, type ServerProduct, type StoreProduct } from "./model";

const base = (subdomain: string) => `/storefront/${encodeURIComponent(subdomain)}`;

/** docs/02 | Shipping: price بقيمة null يعني أن المتجر لا يشحن إلى المحافظة */
export const getShippingPrice = (subdomain: string, governorateId: string) =>
  request<{ price: string } | null>(`${base(subdomain)}/shipping?governorateId=${encodeURIComponent(governorateId)}`);

export interface HomeProducts {
  top: StoreProduct[];
  latest: StoreProduct[];
}

/** أكبر عدد يعرضه قسم في الصفحة الرئيسية */
const HOME_LIMIT = 12;

export async function listHomeProducts(subdomain: string): Promise<HomeProducts> {
  const sorted = async (sort: "top" | "latest") =>
    (await request<ServerProduct[]>(`${base(subdomain)}/products?sort=${sort}&limit=${HOME_LIMIT}`)).map(fromServer);
  const [top, latest] = await Promise.all([sorted("top"), sorted("latest")]);
  return { top, latest };
}

/** null لمنتج لم يعد متاحاً */
export async function findProduct(subdomain: string, slug: string): Promise<StoreProduct | null> {
  try {
    return fromServer(await request<ServerProduct>(`${base(subdomain)}/products/${encodeURIComponent(slug)}`));
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}

export interface OrderBody {
  customer: { name: string; phone: string };
  shippingAddress: { governorateId: string; cityId: string; street: string };
  items: { productId: string; variantId?: string; quantity: number }[];
  couponCode?: string;
}

export interface PlacedOrder {
  number: number;
  total: string;
  shippingFee: string;
  discount: string;
  currency: string;
}

export const placeOrder = (subdomain: string, idempotencyKey: string, body: OrderBody) =>
  customerApi(subdomain).placeOrder<PlacedOrder>({ idempotencyKey, ...body });

/** دولة المتجر من صفحته العامة. null إلى أن ينفذ الخادم المسار */
export const getStoreCountry = (subdomain: string) =>
  request<{ countryId?: string }>(base(subdomain)).then((store) => store.countryId ?? null, () => null);
