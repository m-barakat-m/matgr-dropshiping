import { Themes } from "@/features/themes/Themes";
import { loadThemes } from "@/features/themes/themes.server";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.themes");

export default function Page() {
  return <Themes themes={loadThemes()} />;
}
