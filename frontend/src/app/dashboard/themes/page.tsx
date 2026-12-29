import { Gallery } from "@/features/theme-studio/Gallery";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.themes");

export default function Page() {
  return <Gallery />;
}
