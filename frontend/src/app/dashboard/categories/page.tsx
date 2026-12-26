import { Categories } from "@/features/categories/Categories";
import { loadLocales } from "@/i18n/locales.server";
import { pageMetadata } from "@/i18n/server";
import { DEFAULT_LOCALE } from "@/i18n/types";

export const generateMetadata = () => pageMetadata("nav.categories");

export default function Page() {
  const languages = loadLocales().map(({ code, name }) => ({ code, name }));
  return <Categories languages={languages} defaultLanguage={DEFAULT_LOCALE} />;
}
