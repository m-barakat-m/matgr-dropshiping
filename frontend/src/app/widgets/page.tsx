import { pageMetadata } from "@/i18n/server";
import { Showcase } from "@/features/showcase/Showcase";

export const generateMetadata = () => pageMetadata("showcase.title");

export default function Page() {
  return <Showcase />;
}
