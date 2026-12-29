import { Notifications } from "@/features/admin/Notifications";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.notifications");

export default function Page() {
  return <Notifications />;
}
