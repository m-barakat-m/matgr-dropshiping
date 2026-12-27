import { Stores } from "@/features/admin/Stores";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.stores");

export default function Page() {
  return <Stores />;
}
