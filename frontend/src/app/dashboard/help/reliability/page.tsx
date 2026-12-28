import { ReliabilityHelp } from "@/features/help/ReliabilityHelp";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("help.reliability.title");

export default function Page() {
  return <ReliabilityHelp />;
}
