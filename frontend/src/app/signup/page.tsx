import { pageMetadata } from "@/i18n/server";
import { AuthScreen } from "@/features/auth/AuthScreen";

export const generateMetadata = () => pageMetadata("auth.signup.title");

export default function Page() {
  return <AuthScreen mode="signup" />;
}
