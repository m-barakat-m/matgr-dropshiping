import { ProductEditor } from "@/features/products/ProductEditor";
import { loadLocales } from "@/i18n/locales.server";
import { pageMetadata } from "@/i18n/server";
import { DEFAULT_LOCALE } from "@/i18n/types";

export const generateMetadata = () => pageMetadata("products.editTitle");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const languages = loadLocales().map(({ code, name }) => ({ code, name }));
  return <ProductEditor productId={id} languages={languages} defaultLanguage={DEFAULT_LOCALE} />;
}
