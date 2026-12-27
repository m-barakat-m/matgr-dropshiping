import { Pricing } from "@/features/admin/Pricing";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("admin.pricing");

export default function Page() {
  return <Pricing />;
}
