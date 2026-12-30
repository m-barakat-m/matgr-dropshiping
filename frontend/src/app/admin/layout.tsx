import type { ReactNode } from "react";
import { AdminShell } from "@/features/admin/AdminShell";

export const metadata = { robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
