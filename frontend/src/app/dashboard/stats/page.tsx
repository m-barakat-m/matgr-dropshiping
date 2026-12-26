import { Stats } from "@/features/stats/Stats";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.stats");

export default function Page() {
  return <Stats />;
}
