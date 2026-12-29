import { loadPreview } from "@/features/storefront-themes/preview.server";
import { ThemedProduct } from "@/features/storefront-themes/ThemedProduct";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("storefront.products");

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ theme: string; slug: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { theme, slug } = await params;
  const { mode } = await searchParams;
  return <ThemedProduct slug={slug} {...loadPreview(theme, mode)} />;
}
