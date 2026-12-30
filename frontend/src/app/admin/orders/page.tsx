import { Orders } from "@/features/admin/Orders";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.nav.orders");

export default function Page() {
  return <Orders />;
}
