import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { robots: { index: false, follow: false }, other: {} };
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: ReactNode }) {
  return <AuthShell homeLink>{children}</AuthShell>;
}
