import { CheckoutView } from "@/features/storefront/CheckoutView";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("checkout.title");

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <CheckoutView subdomain={subdomain} />;
}
