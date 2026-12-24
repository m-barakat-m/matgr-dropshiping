import { ForgotPasswordScreen } from "@/features/auth/RecoveryScreens";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("auth.forgot.title");

export default function Page() {
  return <ForgotPasswordScreen />;
}
