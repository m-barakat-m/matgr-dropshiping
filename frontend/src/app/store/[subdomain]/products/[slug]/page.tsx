import { notFound } from "next/navigation";
import { ProductView } from "@/features/storefront/ProductView";
import { sampleProducts } from "@/features/storefront/sample";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("storefront.products");

export default async function Page({ params }: { params: Promise<{ subdomain: string; slug: string }> }) {
  const { subdomain, slug } = await params;
  const product = sampleProducts.find((item) => item.slug === slug);
  if (!product) notFound();
  return <ProductView subdomain={subdomain} product={product} />;
}
