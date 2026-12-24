import { pageMetadata } from "@/i18n/server";
import { Overview } from "@/features/dashboard/Overview";

export const generateMetadata = () => pageMetadata("nav.overview");

export default function Page() {
  return <Overview />;
}
