import { API_URL } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { findProduct, listHomeProducts, type HomeProducts } from "./api";
import type { StoreProduct } from "./model";
import { sampleProducts } from "./sample";

const sampleHome: HomeProducts = { top: sampleProducts, latest: [...sampleProducts].reverse() };

export const useHomeProducts = (subdomain: string) =>
  useResource(API_URL ? subdomain : undefined, listHomeProducts, sampleHome);

async function loadCart(key: string): Promise<StoreProduct[]> {
  const [subdomain = "", ...slugs] = key.split("|");
  const found = await Promise.all(slugs.map((slug) => findProduct(subdomain, slug)));
  return found.filter((product) => product !== null);
}

/** منتجات السلة فقط، بأسعارها ومخزونها الحاليين */
export function useCartProducts(subdomain: string, slugs: string[]) {
  const key = [subdomain, ...[...new Set(slugs)].sort()].join("|");
  return useResource(API_URL ? key : undefined, loadCart, sampleProducts);
}
