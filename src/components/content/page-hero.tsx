import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export type Crumb = { name: string; url: string };

export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-hero-muted">
        {trail.map((crumb, index) => (
          <li key={crumb.url} className="flex items-center gap-1">
            {index > 0 && <ChevronRight className="size-3" aria-hidden="true" />}
            {index === trail.length - 1 ? (
              <span aria-current="page" className="font-semibold text-hero-foreground">
                {crumb.name}
              </span>
            ) : (
              <Link href={crumb.url} className="hover:text-hero-accent">
                {crumb.name}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The top of a database page: where you are, the one H1 and a short line under it. */
export function PageHero({
  trail,
  title,
  text,
  children,
}: {
  trail: Crumb[];
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <section className="hero-surface relative overflow-hidden border-b border-hero-border">
      <div className="grid-pattern absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <Breadcrumbs trail={trail} />
        <h1 className="mt-4 max-w-3xl font-display text-3xl font-bold text-balance text-hero-foreground sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {text && <p className="mt-3 max-w-2xl text-base text-pretty text-hero-muted">{text}</p>}
        {children}
      </div>
    </section>
  );
}
