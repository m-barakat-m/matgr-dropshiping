import { Staff } from "@/features/admin/Staff";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.staff");

export default function Page() {
  return <Staff />;
}
