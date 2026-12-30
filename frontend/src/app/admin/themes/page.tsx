import { Themes } from "@/features/admin/Themes";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.themes");

export default function Page() {
  return <Themes />;
}
