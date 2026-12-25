import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { robots: { index: false, follow: false }, other: {} };
export const dynamic = "force-dynamic";

// Each screen brings its own split layout: sign-up mirrors sign-in.
export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
