import { CartView } from "@/features/storefront/CartView";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("storefront.cart");

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <CartView subdomain={subdomain} />;
}
