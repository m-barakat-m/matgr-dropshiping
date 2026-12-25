import { Plans } from "@/features/plans/Plans";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.plans");

export default function Page() {
  return <Plans />;
}
