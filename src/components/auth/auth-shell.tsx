import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import logo from "@/assets/logo.png";
import { ThemeToggle } from "@/components/theme-toggle";
import { company } from "@/data/companyData";
import { cn } from "@/lib/utils";
import { Showcase, type ShowcaseVariant } from "./showcase";

const PILL =
  "inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold shadow-sm transition-colors hover:border-primary/50";

/**
 * The split screen of every sign-in step: the form on one side, the company on the other. Sign-up
 * puts the form first; the other screens put it second. Phones see the form only.
 */
export function AuthShell({
  children,
  variant,
}: {
  children: ReactNode;
  variant: ShowcaseVariant;
}) {
  const formFirst = variant === "signup";
  const console_ = variant === "console";

  const brand = (
    <span className="flex items-center gap-2.5">
      <Image src={logo} alt="" width={40} height={40} className="h-10 w-auto object-contain" />
      <span className="font-display text-sm font-extrabold tracking-wide">{company.name}</span>
    </span>
  );

  return (
    <div
      className={cn(
        "grid min-h-screen",
        formFirst
          ? "lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]"
          : "lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]",
      )}
    >
      <div className={cn("relative flex min-h-screen flex-col", !formFirst && "lg:order-last")}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-48 left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        </div>
        <header className="relative flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          {console_ ? (
            <span />
          ) : (
            <Link href="/" className={PILL}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Home
            </Link>
          )}
          <ThemeToggle />
        </header>
        <main
          id="main-content"
          className="relative flex flex-1 flex-col items-center justify-center px-4 pt-2 pb-10"
        >
          <div className="mb-6">
            {console_ ? (
              brand
            ) : (
              <Link href="/" className="block rounded-lg">
                {brand}
              </Link>
            )}
          </div>
          {children}
        </main>
      </div>
      <Showcase variant={variant} />
    </div>
  );
}
