import { Plans } from "@/features/admin/Plans";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.plans");

export default function Page() {
  return <Plans />;
}
