import { Team } from "@/features/team/Team";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.team");

export default function Page() {
  return <Team />;
}
