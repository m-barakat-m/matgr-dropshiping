import { notFound } from "next/navigation";
import { ProductLoader } from "@/features/storefront/ProductLoader";
import { ProductView } from "@/features/storefront/ProductView";
import { sampleProducts } from "@/features/storefront/sample";
import { pageMetadata } from "@/i18n/server";
import { API_URL } from "@/lib/api";

export const generateMetadata = () => pageMetadata("storefront.products");

export default async function Page({ params }: { params: Promise<{ subdomain: string; slug: string }> }) {
  const { subdomain, slug } = await params;
  // Next يمرر المقطع مرمزاً، والأسماء العربية تحتاج فكه
  if (API_URL) return <ProductLoader subdomain={subdomain} slug={decodeURIComponent(slug)} />;
  const product = sampleProducts.find((item) => item.slug === slug);
  if (!product) notFound();
  return <ProductView subdomain={subdomain} product={product} />;
}
