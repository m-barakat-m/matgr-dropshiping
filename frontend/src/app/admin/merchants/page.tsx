import { Merchants } from "@/features/admin/Merchants";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.merchants");

export default function Page() {
  return <Merchants />;
}
