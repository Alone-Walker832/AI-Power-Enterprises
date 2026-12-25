"use client";

import { ArrowRight, CalendarCheck, CheckCircle2, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { PublicService } from "@/lib/public-data";
import { bookHref, categoriesOf } from "@/lib/public-map";
import { cn } from "@/lib/utils";

function ServiceCard({ service }: { service: PublicService }) {
  const href = `/services/${service.slug}`;
  return (
    <article className="card-lift flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card">
      {service.image && (
        <div className="relative aspect-[16/9] bg-muted">
          <Image
            src={service.image.src}
            alt={service.image.alt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 400px"
            className="object-cover"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        {service.category && (
          <p className="text-xs text-muted-foreground">{service.category.name}</p>
        )}
        <h2 className="mt-1 font-display text-lg font-bold text-balance">
          <Link href={href} className="hover:text-primary">
            {service.title}
          </Link>
        </h2>
        {service.summary && <p className="mt-2 text-sm text-muted-foreground">{service.summary}</p>}
        {service.items.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {service.items.slice(0, 4).map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            {service.duration ? (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Clock className="size-3.5" aria-hidden="true" /> {service.duration}
              </span>
            ) : (
              <span />
            )}
            <span className="font-semibold text-primary">Price on request</span>
          </div>
          <div className="flex gap-2">
            <Button asChild className="h-11 flex-1 rounded-xl">
              <Link href={bookHref(service.title)}>
                <CalendarCheck aria-hidden="true" /> Book Service
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl">
              <Link href={href} aria-label={`Details of ${service.title}`}>
                Details <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ServiceListing({ services }: { services: PublicService[] }) {
  const [active, setActive] = useState("");
  const categories = categoriesOf(services);
  const shown = active ? services.filter((s) => s.category?.slug === active) : services;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {categories.length > 0 && (
        <div role="group" aria-label="Category" className="mb-6 flex flex-wrap gap-2">
          {[{ slug: "", name: "All services", count: services.length }, ...categories].map(
            (category) => (
              <button
                key={category.slug}
                type="button"
                aria-pressed={active === category.slug}
                onClick={() => setActive(category.slug)}
                className={cn(
                  "h-11 rounded-full border px-5 text-sm font-semibold transition-colors",
                  active === category.slug
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary/50",
                )}
              >
                {category.name} ({category.count})
              </button>
            ),
          )}
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    </div>
  );
}
