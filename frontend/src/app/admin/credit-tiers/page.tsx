import { CreditTiers } from "@/features/admin/CreditTiers";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.creditTiers");

export default function Page() {
  return <CreditTiers />;
}
