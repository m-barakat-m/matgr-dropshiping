import { Wallet } from "@/features/wallet/Wallet";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.wallet");

export default function Page() {
  return <Wallet />;
}
