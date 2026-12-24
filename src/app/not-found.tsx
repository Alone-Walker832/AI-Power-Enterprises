import type { Metadata } from "next";
import { NotFound } from "@/components/layout/not-found";

export const metadata: Metadata = {
  title: "Page Not Found | AI Power Enterprises",
  robots: { index: false, follow: true },
};

export default function NotFoundPage() {
  return <NotFound />;
}
