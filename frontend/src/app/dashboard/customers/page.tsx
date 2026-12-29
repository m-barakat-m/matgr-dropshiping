import { Customers } from "@/features/customers/Customers";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.customers");

export default function Page() {
  return <Customers />;
}
