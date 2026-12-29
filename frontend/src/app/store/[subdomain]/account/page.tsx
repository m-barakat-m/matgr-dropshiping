import { CustomerAccount } from "@/features/customer/CustomerAccount";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("customer.title");

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <CustomerAccount subdomain={subdomain} />;
}
