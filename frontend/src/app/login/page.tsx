import { pageMetadata } from "@/i18n/server";
import { AuthScreen } from "@/features/auth/AuthScreen";

export const generateMetadata = () => pageMetadata("auth.login.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <AuthScreen mode="login" oauthError={error} />;
}
