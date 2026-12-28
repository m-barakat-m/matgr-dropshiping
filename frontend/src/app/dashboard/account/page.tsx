import { Account } from "@/features/settings/Account";
import { loadLocales } from "@/i18n/locales.server";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.account");

export default function Page() {
  return <Account languages={loadLocales().map(({ code, name }) => ({ code, name }))} />;
}
