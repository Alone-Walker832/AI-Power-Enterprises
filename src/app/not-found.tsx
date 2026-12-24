import type { Metadata } from "next";
import { NotFound } from "@/components/layout/not-found";
import { SiteShell } from "@/components/layout/site-shell";

export const metadata: Metadata = {
  title: "Page Not Found | AI Power Enterprises",
  robots: { index: false, follow: true },
};

export default function NotFoundPage() {
  return (
    <SiteShell>
      <NotFound />
    </SiteShell>
  );
}
