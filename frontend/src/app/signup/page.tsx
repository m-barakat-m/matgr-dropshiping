import { pageMetadata } from "@/i18n/server";
import { AuthScreen } from "@/features/auth/AuthScreen";

export const generateMetadata = () => pageMetadata("auth.signup.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  return <AuthScreen mode="signup" referralCode={ref} />;
}
