"use client";

import Link from "next/link";
import Image from "next/image";
import { type ElementType } from "react";
import { reveal } from "@/lib/reveal";
import {
  Server,
  ArrowLeft,
  Cpu,
  MemoryStick,
  HardDrive,
  Network,
  Zap,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Layers,
  Tag,
  Calendar,
  Settings,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { quoteHref, quoteMessage, whatsappWith, type Contact } from "@/lib/public-map";
import { QuoteButton } from "@/components/shop/quote-button";
import { SaveButton } from "@/components/shop/save-button";
import { company } from "@/data/companyData";
import partnerHp from "@/assets/partners/hp.jpeg";
import partnerDell from "@/assets/partners/dell.jpeg";
import { ServerGallery } from "@/components/servers/server-gallery";
import type { CatalogServer } from "@/lib/catalog";
import { PriceNotice } from "@/components/marketing/price-notice";
import { AddToOrder } from "@/components/orders/add-to-order";

// ═══════════════════════════════════════════════════════════════════
// SPEC ROW
// ═══════════════════════════════════════════════════════════════════
function SpecRow({
  icon: Icon,
  label,
  value,
}: {
  icon: ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-border/60 last:border-0">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className="mt-0.5 text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// RELATED CARD
// ═══════════════════════════════════════════════════════════════════
function RelatedCard({ server }: { server: CatalogServer }) {
  const isHpe = server.brand === "hpe";
  const logo = isHpe ? partnerHp : partnerDell;
  return (
    <Link
      href={`/servers/${server.slug}`}
      className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted/60 border border-border">
        <Image
          src={logo}
          alt={server.brand}
          className="h-5 w-auto object-contain opacity-70"
          loading="lazy"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
          {server.shortModel}
        </p>
        <p className="text-[10px] text-muted-foreground">
          {[server.generation, server.formFactor].filter(Boolean).join(" · ")}
        </p>
      </div>
      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
    </Link>
  );
}

// ═══════════════════════════════════════════════════════════════════
// DETAIL PAGE
// ═══════════════════════════════════════════════════════════════════
export function ServerDetail({
  server,
  related,
  contact,
}: {
  server: CatalogServer;
  related: CatalogServer[];
  contact: Contact;
}) {
  const isHpe = server.brand === "hpe";
  const logo = isHpe ? partnerHp : partnerDell;
  const brandAccent = isHpe
    ? "text-[#00755A] dark:text-[#01A982]"
    : "text-[#006A9C] dark:text-[#3AA8E0]";
  const brandBg = isHpe
    ? "bg-[#01A982]/10 border-[#01A982]/20"
    : "bg-[#007DB8]/10 border-[#007DB8]/20";
  const path = `/servers/${server.slug}`;
  // Only a model saved in the dashboard, and not sold out, can go into the cart.
  const orderable = Boolean(server.id) && server.stock !== 0;
  const chat = whatsappWith(contact, quoteMessage(server.model, `${company.website}${path}`));

  return (
    <>
      {/* ═══ HERO ═══ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-hero via-hero/95 to-hero/80 py-8 sm:py-10">
        <div className="grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="mb-4 flex items-center gap-1.5 text-xs text-hero-muted">
            <Link href="/" className="hover:text-hero-accent transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/servers" className="hover:text-hero-accent transition-colors">
              Servers
            </Link>
            <span>/</span>
            <span className="text-hero-foreground font-medium">{server.shortModel}</span>
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="space-y-4">
              {/* Brand + badges */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${brandBg}`}
                >
                  <Image
                    src={logo}
                    alt={server.brand}
                    className="h-4 w-auto object-contain"
                    loading="eager"
                  />
                  <span
                    className={`text-[10px] font-bold uppercase tracking-widest ${brandAccent}`}
                  >
                    {isHpe ? "HPE ProLiant" : "Dell PowerEdge"}
                  </span>
                </div>
                {server.formFactor && (
                  <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
                    {server.formFactor} Rack
                  </Badge>
                )}
                {server.generation && (
                  <Badge variant="outline" className="text-[10px]">
                    {[server.generation, server.generationYear].filter(Boolean).join(" · ")}
                  </Badge>
                )}
              </div>

              {/* Model name */}
              <h1 className="font-display text-2xl font-bold text-hero-foreground sm:text-3xl lg:text-4xl xl:text-5xl leading-tight">
                {server.model}
              </h1>

              {/* Tagline */}
              {server.tagline && (
                <p className="text-base text-hero-muted sm:text-lg">{server.tagline}</p>
              )}

              {/* Description */}
              {server.description && (
                <p className="text-sm text-hero-muted/90 leading-relaxed">{server.description}</p>
              )}

              {/* CTA buttons */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                {orderable && (
                  <AddToOrder
                    kind="server"
                    id={server.id!}
                    path={path}
                    className="w-full sm:w-auto"
                  />
                )}
                <QuoteButton
                  name={server.model}
                  path={path}
                  size="lg"
                  variant={orderable ? "outline" : "default"}
                  className={
                    orderable
                      ? "h-12 w-full border-hero-border bg-transparent text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground sm:w-auto"
                      : "glow-ring h-12 w-full sm:w-auto"
                  }
                />
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 w-full border-hero-border bg-transparent text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground sm:w-auto"
                >
                  <a href={chat} target="_blank" rel="noopener noreferrer">
                    WhatsApp Enquiry
                  </a>
                </Button>
                {server.id && (
                  <SaveButton
                    kind="server"
                    id={server.id}
                    path={path}
                    size="lg"
                    className="h-12 w-full border-hero-border bg-transparent text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground sm:w-auto"
                  />
                )}
              </div>
              <PriceNotice kind={orderable ? "item" : "quote"} />
            </div>

            {/* Right — photos when available, otherwise the front-panel illustration */}
            {server.gallery.length > 0 ? (
              <div className="flex justify-center">
                <ServerGallery images={server.gallery} />
              </div>
            ) : (
              <div className="animate-in fade-in zoom-in-95 duration-500 hidden lg:flex flex-col items-center justify-center">
                {/* Server front panel illustration */}
                <div className="w-full max-w-sm rounded-2xl border border-hero-border bg-hero-foreground/5 p-6 backdrop-blur-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <Image
                      src={logo}
                      alt={server.brand}
                      className="h-8 w-auto object-contain opacity-80"
                      loading="eager"
                    />
                    <div className="flex items-center gap-1.5">
                      <div className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[10px] text-hero-muted font-medium">Online</span>
                    </div>
                  </div>
                  {/* Rack unit visual */}
                  <div className="space-y-1.5">
                    {Array.from({
                      length: server.formFactor === "1U" ? 3 : server.formFactor === "4U" ? 8 : 5,
                    }).map((_, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-1.5 h-5 rounded-sm bg-hero-foreground/10 border border-hero-border/40 px-2"
                      >
                        <div className="flex flex-1 gap-0.5">
                          {Array.from({ length: 12 }).map((_, j) => (
                            <div key={j} className="h-2 flex-1 rounded-sm bg-hero-foreground/15" />
                          ))}
                        </div>
                        <div className="flex gap-0.5 shrink-0">
                          <div
                            className={`size-1.5 rounded-full ${i === 0 ? "bg-emerald-400/70" : "bg-hero-foreground/20"}`}
                          />
                          <div className="size-1.5 rounded-full bg-hero-foreground/15" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-center">
                    <p className="font-display text-sm font-bold text-hero-foreground">
                      {server.shortModel}
                    </p>
                    <p className={`text-xs font-semibold mt-0.5 ${brandAccent}`}>
                      {[server.generation, server.formFactor].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══ MAIN CONTENT ═══ */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* ── LEFT: Specs + Highlights + Use Cases ── */}
          <div className="lg:col-span-2 space-y-8">
            {/* Technical Specifications */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Cpu className="size-4 text-primary" />
                <h2 className="font-display text-lg font-bold sm:text-xl">
                  Technical Specifications
                </h2>
              </div>
              <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
                <div className="divide-y divide-border/60 px-5">
                  {server.cpu && <SpecRow icon={Cpu} label="Processors" value={server.cpu} />}
                  {server.sockets !== null && (
                    <SpecRow
                      icon={Layers}
                      label="Processor Sockets"
                      value={`${server.sockets}-socket platform`}
                    />
                  )}
                  {server.ram && (
                    <SpecRow icon={MemoryStick} label="Maximum Memory" value={server.ram} />
                  )}
                  {server.dimmSlots !== null && (
                    <SpecRow
                      icon={Tag}
                      label="Memory Slots"
                      value={`${server.dimmSlots} DIMM slots`}
                    />
                  )}
                  {server.storage && (
                    <SpecRow icon={HardDrive} label="Drive Configuration" value={server.storage} />
                  )}
                  {server.raid && <SpecRow icon={HardDrive} label="RAID" value={server.raid} />}
                  {server.specs.map((spec, index) => (
                    <SpecRow
                      key={`${spec.label}-${index}`}
                      icon={
                        spec.label === "Networking"
                          ? Network
                          : spec.label === "Power Supply"
                            ? Zap
                            : Settings
                      }
                      label={spec.label}
                      value={spec.value}
                    />
                  ))}
                  {server.idrac && (
                    <SpecRow
                      icon={Settings}
                      label={
                        server.brand === "hpe"
                          ? "Remote Management (iLO)"
                          : "Remote Management (iDRAC)"
                      }
                      value={server.idrac}
                    />
                  )}
                  {server.formFactor && (
                    <SpecRow
                      icon={Server}
                      label="Form Factor"
                      value={`${server.formFactor} Rack`}
                    />
                  )}
                  {server.generation && (
                    <SpecRow
                      icon={Calendar}
                      label="Generation"
                      value={
                        server.generationYear
                          ? `${server.generation} (${server.generationYear})`
                          : server.generation
                      }
                    />
                  )}
                  {server.condition && (
                    <SpecRow icon={ShieldCheck} label="Condition" value={server.condition} />
                  )}
                  {server.stock !== null && (
                    <SpecRow
                      icon={Tag}
                      label="Stock"
                      value={server.stock > 0 ? "In stock" : "Out of stock"}
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Key Highlights */}
            <section hidden={server.highlights.length === 0}>
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="size-4 text-primary" />
                <h2 className="font-display text-lg font-bold sm:text-xl">Key Highlights</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {server.highlights.map((h) => (
                  <div
                    key={h}
                    {...reveal({ x: -10 })}
                    className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3.5 shadow-sm"
                  >
                    <CheckCircle2 className="size-4 shrink-0 text-primary mt-0.5" />
                    <span className="text-sm text-foreground">{h}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Use Cases */}
            <section hidden={server.useCases.length === 0}>
              <div className="flex items-center gap-2 mb-4">
                <Layers className="size-4 text-primary" />
                <h2 className="font-display text-lg font-bold sm:text-xl">Ideal Use Cases</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {server.useCases.map((uc) => (
                  <span
                    key={uc}
                    className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
                  >
                    {uc}
                  </span>
                ))}
              </div>
            </section>
          </div>

          {/* ── RIGHT: Quote CTA + Related ── */}
          <div className="space-y-6">
            {/* Quote CTA card */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 to-primary/5 p-5">
              <Server className="size-7 text-primary mb-3" />
              <h3 className="font-display text-base font-bold sm:text-lg">Get a Quote</h3>
              <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                Need pricing, availability, or deployment details for the {server.shortModel}? Our
                team will respond within 30 minutes.
              </p>
              <div className="mt-4 space-y-2">
                <Button asChild size="sm" className="w-full glow-ring">
                  <Link href={quoteHref(server.model, path)} prefetch={false}>
                    Request Quote
                    <ArrowRight className="ml-1.5 size-3.5" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href={contact.telHref} aria-label={`Call ${contact.phone}`}>
                    {contact.phone}
                  </a>
                </Button>
                <Button asChild variant="ghost" size="sm" className="w-full text-xs">
                  <a href={chat} target="_blank" rel="noopener noreferrer">
                    WhatsApp Enquiry
                  </a>
                </Button>
              </div>
            </div>

            {/* Back to catalog */}
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/servers">
                <ArrowLeft className="mr-1.5 size-3.5" />
                Back to Server Catalog
              </Link>
            </Button>

            {/* Related servers */}
            {related.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-bold mb-3 flex items-center gap-1.5">
                  <Server className="size-4 text-muted-foreground" />
                  Related {isHpe ? "HPE" : "Dell"} {server.formFactor} Servers
                </h3>
                <div className="space-y-2">
                  {related.map((rel) => (
                    <RelatedCard key={rel.slug} server={rel} />
                  ))}
                </div>
              </div>
            )}

            {/* SLA promo */}
            <div className="rounded-xl border border-border bg-card p-4 text-center">
              <ShieldCheck className="mx-auto size-6 text-primary mb-2" />
              <p className="text-xs font-bold text-foreground">30-Min SLA Response</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Hardware support contracts available for all models
              </p>
              <Button asChild variant="link" size="sm" className="mt-1 h-auto p-0 text-xs">
                <Link href="/sla">View SLA Details →</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
