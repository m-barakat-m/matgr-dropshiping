import { CustomerResetPassword } from "@/features/customer/RecoveryScreens";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("auth.reset.title");

interface Props {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function Page({ params, searchParams }: Props) {
  const [{ subdomain }, { token = "" }] = await Promise.all([params, searchParams]);
  return <CustomerResetPassword subdomain={subdomain} token={token} />;
}
