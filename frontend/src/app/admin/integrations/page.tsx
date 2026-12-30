import { Integrations } from "@/features/admin/Integrations";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.integrations");

export default function Page() {
  return <Integrations />;
}
