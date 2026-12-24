import { Orders } from "@/features/orders/Orders";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.orders");

export default function Page() {
  return <Orders />;
}
