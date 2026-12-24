import { VerifyEmailScreen } from "@/features/auth/RecoveryScreens";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("auth.verify.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <VerifyEmailScreen token={token} />;
}
