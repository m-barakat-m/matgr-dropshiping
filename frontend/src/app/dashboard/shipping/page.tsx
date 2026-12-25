import { Shipping } from "@/features/shipping/Shipping";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.shipping");

export default function Page() {
  return <Shipping />;
}
