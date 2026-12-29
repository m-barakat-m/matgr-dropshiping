import { Customizer } from "@/features/theme-studio/Customizer";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("themeStudio.customize");

export default function Page() {
  return <Customizer />;
}
