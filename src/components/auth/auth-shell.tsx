import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import logo from "@/assets/logo.png";
import { ThemeToggle } from "@/components/theme-toggle";
import { company } from "@/data/companyData";

/** A quiet, centred screen without the marketing header, for sign-in pages. */
export function AuthShell({ children, homeLink }: { children: ReactNode; homeLink?: boolean }) {
  const brand = (
    <span className="flex items-center gap-2.5">
      <Image src={logo} alt="" width={36} height={36} className="h-9 w-auto object-contain" />
      <span className="font-display text-sm font-bold tracking-wide text-foreground">
        {company.name}
      </span>
    </span>
  );

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="grid-pattern absolute inset-0 opacity-40" />
        <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
      </div>
      <header className="relative flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        {homeLink ? (
          <Link href="/" className="rounded-lg focus-visible:ring-2 focus-visible:ring-primary">
            {brand}
          </Link>
        ) : (
          brand
        )}
        <ThemeToggle />
      </header>
      <main
        id="main-content"
        className="relative flex flex-1 flex-col items-center justify-center px-4 py-8"
      >
        {children}
        {homeLink && (
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to website
          </Link>
        )}
      </main>
    </div>
  );
}
