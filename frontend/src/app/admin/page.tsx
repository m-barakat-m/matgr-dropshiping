import { Overview } from "@/features/admin/Overview";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.overview");

export default function Page() {
  return <Overview />;
}
