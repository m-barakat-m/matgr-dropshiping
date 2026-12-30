import { Subscriptions } from "@/features/admin/Subscriptions";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.subscriptions");

export default function Page() {
  return <Subscriptions />;
}
