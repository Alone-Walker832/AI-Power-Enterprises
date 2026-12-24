import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

// Reached only through ADMIN_PATH (see src/proxy.ts). Nothing here is indexed or linked.
export const metadata: Metadata = {
  title: "Platform console",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
  openGraph: null,
  twitter: null,
  other: {},
};
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
