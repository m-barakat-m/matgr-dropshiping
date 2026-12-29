import { StoreAudit } from "@/features/audit/StoreAudit";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.audit");

export default function Page() {
  return <StoreAudit />;
}
