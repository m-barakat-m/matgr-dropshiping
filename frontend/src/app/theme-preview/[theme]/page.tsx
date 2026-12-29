import { loadPreview } from "@/features/storefront-themes/preview.server";
import { ThemedStorefront } from "@/features/storefront-themes/ThemedStorefront";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("storefront.products");

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ theme: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { theme } = await params;
  const { mode } = await searchParams;
  return <ThemedStorefront {...loadPreview(theme, mode)} />;
}
