import { Audit } from "@/features/admin/Audit";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.audit");

export default function Page() {
  return <Audit />;
}
