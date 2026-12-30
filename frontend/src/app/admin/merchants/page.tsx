import { Merchants } from "@/features/admin/Merchants";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.merchants");

export default function Page() {
  return <Merchants />;
}
