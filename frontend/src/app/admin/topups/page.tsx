import { Topups } from "@/features/admin/Topups";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.topups");

export default function Page() {
  return <Topups />;
}
