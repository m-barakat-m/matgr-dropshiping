import { Settings } from "@/features/settings/Settings";
import { loadLocales } from "@/i18n/locales.server";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.storeSettings");

export default function Page() {
  return <Settings languages={loadLocales().map(({ code, name }) => ({ code, name }))} />;
}
