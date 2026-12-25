import { Referral } from "@/features/referral/Referral";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.referral");

export default function Page() {
  return <Referral />;
}
