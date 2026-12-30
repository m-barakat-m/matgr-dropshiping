import { Analytics } from "@/features/admin/Analytics";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.analytics");

export default function Page() {
  return <Analytics />;
}
