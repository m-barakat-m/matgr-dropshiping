import { StoreForm } from "@/features/stores/StoreForm";
import { loadLocales } from "@/i18n/locales.server";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("stores.create");

export default function Page() {
  return <StoreForm languages={loadLocales().map(({ code, name }) => ({ code, name }))} />;
}
