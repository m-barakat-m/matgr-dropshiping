import { Roles } from "@/features/roles/Roles";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.roles");

export default function Page() {
  return <Roles />;
}
