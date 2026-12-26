import { Gateways } from "@/features/gateways/Gateways";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.gateways");

export default function Page() {
  return <Gateways />;
}
