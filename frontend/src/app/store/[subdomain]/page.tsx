import { HomeView } from "@/features/storefront/HomeView";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("storefront.products");

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <HomeView subdomain={subdomain} />;
}
