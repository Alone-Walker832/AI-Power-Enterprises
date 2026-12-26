import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bell, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import logo from "@/assets/logo.png";
import { signOut } from "@/app/(auth)/actions";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { company } from "@/data/companyData";
import { requireUser } from "@/lib/auth/session";
import { unreadCount } from "@/lib/dashboard/data.server";

export const metadata: Metadata = {
  title: "My account | AI Power Enterprises",
  robots: { index: false, follow: false },
  other: {},
};
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: ReactNode }) {
  const { supabase, user } = await requireUser();
  const unread = await unreadCount(supabase, user.id);
  return (
    <div className="flex min-h-screen flex-col bg-muted/30 print:min-h-0 print:bg-white">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg">
            <Image src={logo} alt="" width={32} height={32} className="h-8 w-auto object-contain" />
            <span className="min-w-0 font-display text-sm leading-tight font-bold">
              {company.name}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {/* Keeps the unread count fresh while an account page is open. */}
            <LiveRefresh seconds={90} />
            <Link
              href="/dashboard/notifications"
              aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
              className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-primary/50"
            >
              <Bell className="size-4" aria-hidden="true" />
              {unread > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground"
                >
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
            <ThemeToggle />
            <form action={signOut}>
              <Button type="submit" variant="outline" className="h-11 rounded-full px-4">
                <LogOut aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </Button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row md:py-10">
        <DashboardNav />
        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
