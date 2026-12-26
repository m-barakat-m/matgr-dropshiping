import { TrackOrder } from "@/features/tracking/TrackOrder";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("tracking.title");

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <TrackOrder subdomain={subdomain} />;
}
