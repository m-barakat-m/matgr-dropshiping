import { AdminLogin } from "@/features/admin/Login";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.login.title");

export default function Page() {
  return <AdminLogin />;
}
