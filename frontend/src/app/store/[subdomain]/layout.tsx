import type { ReactNode } from "react";
import { StoreChrome } from "@/features/storefront/StoreChrome";
import { loadThemes } from "@/features/themes/themes.server";

interface Props {
  params: Promise<{ subdomain: string }>;
  children: ReactNode;
}

export default async function Layout({ params, children }: Props) {
  const { subdomain } = await params;
  return <StoreChrome subdomain={subdomain} themes={loadThemes()}>{children}</StoreChrome>;
}
