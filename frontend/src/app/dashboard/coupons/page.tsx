import { Coupons } from "@/features/coupons/Coupons";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.coupons");

export default function Page() {
  return <Coupons />;
}
