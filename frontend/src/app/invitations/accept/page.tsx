import { AcceptInvitation } from "@/features/team/AcceptInvitation";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("invitation.title");

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <AcceptInvitation token={(await searchParams).token} />;
}
