import { pageMetadata } from "@/i18n/server";
import { AuthScreen } from "@/features/auth/AuthScreen";

export const generateMetadata = () => pageMetadata("auth.login.title");

export default function Page() {
  return <AuthScreen mode="login" />;
}
