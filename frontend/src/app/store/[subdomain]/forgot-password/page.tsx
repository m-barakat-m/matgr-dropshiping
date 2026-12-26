import { CustomerForgotPassword } from "@/features/customer/RecoveryScreens";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("auth.forgot.title");

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <CustomerForgotPassword subdomain={subdomain} />;
}
