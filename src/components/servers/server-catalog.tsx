"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, createContext, useContext } from "react";
import { reveal } from "@/lib/reveal";
import {
  Server,
  Filter,
  ArrowRight,
  Cpu,
  MemoryStick,
  HardDrive,
  ChevronRight,
  Layers,
  Zap,
  ShieldCheck,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { quoteMessage, whatsappWith, type Contact } from "@/lib/public-map";
import { AddToOrder } from "@/components/orders/add-to-order";
import { QuoteButton } from "@/components/shop/quote-button";
import { company } from "@/data/companyData";
import partnerHp from "@/assets/partners/hp.jpeg";
import partnerDell from "@/assets/partners/dell.jpeg";
import type { StaticImageData } from "next/image";
import type { CatalogServer } from "@/lib/catalog";

// ═══════════════════════════════════════════════════════════════════
// SERVER CARD
// ═══════════════════════════════════════════════════════════════════
// Every card opens a chat on the number saved in Settings.
const ContactContext = createContext<Contact | null>(null);

function ServerCard({ server, index }: { server: CatalogServer; index: number }) {
  const contact = useContext(ContactContext)!;
  const isHpe = server.brand === "hpe";
  const logo = isHpe ? partnerHp : partnerDell;
  const brandColor = isHpe
    ? "from-[#01A982]/20 to-[#01A982]/5"
    : "from-[#007DB8]/20 to-[#007DB8]/5";
  const badgeColor = isHpe
    ? "bg-[#01A982]/10 text-[#00755A] dark:text-[#01A982] border-[#01A982]/30"
    : "bg-[#007DB8]/10 text-[#006A9C] dark:text-[#3AA8E0] border-[#007DB8]/30";
  const genColor = isHpe
    ? "text-[#00755A] dark:text-[#01A982]"
    : "text-[#006A9C] dark:text-[#3AA8E0]";

  return (
    <div {...reveal({ y: 16, delay: (index % 6) * 0.04 })}>
      {/* The model's name is the link and covers the card; the buttons sit above it. */}
      <article className="defer-card group relative flex h-full flex-col rounded-2xl border border-border bg-card shadow-sm transition-all duration-200 hover:-translate-y-1.5 hover:scale-[1.025] hover:border-primary/40 hover:shadow-xl overflow-hidden">
        {/* Image / Brand area */}
        <div
          className={`relative flex items-center justify-between bg-gradient-to-br ${brandColor} border-b border-border/60 px-4 py-4`}
        >
          <Image
            src={logo}
            alt={isHpe ? "HPE" : "Dell"}
            className="h-7 w-auto object-contain opacity-80"
            loading="lazy"
          />
          <div className="flex items-center gap-1.5">
            {server.formFactor && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeColor}`}
              >
                {server.formFactor}
              </span>
            )}
          </div>
          {/* Server front-panel illustration */}
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        </div>

        {server.gallery[0] ? (
          <div className="relative aspect-[4/3] border-b border-border/40 bg-muted/20">
            <Image
              src={server.gallery[0].src}
              alt={server.gallery[0].alt}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 300px"
              className="object-contain"
            />
          </div>
        ) : (
          /* Server front panel visual */
          <div className="border-b border-border/40 bg-gradient-to-b from-muted/40 to-muted/20 px-4 py-3">
            <div className="flex flex-col gap-1">
              {/* Rack unit bars */}
              {Array.from({
                length: server.formFactor === "1U" ? 2 : server.formFactor === "4U" ? 5 : 3,
              }).map((_, i) => (
                <div key={i} className="flex items-center gap-1">
                  <div className="h-2.5 flex-1 rounded-sm bg-muted-foreground/10 border border-border/40">
                    <div className="flex h-full items-center px-1 gap-0.5">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <div key={j} className="h-1.5 w-1.5 rounded-sm bg-muted-foreground/20" />
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-0.5">
                    <div
                      className={`size-1.5 rounded-full ${i === 0 ? "bg-emerald-400" : "bg-muted-foreground/20"}`}
                    />
                    <div className="size-1.5 rounded-full bg-muted-foreground/15" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex flex-1 flex-col p-4">
          {/* Generation badge */}
          <div className="mb-1.5 flex items-center gap-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-widest ${genColor}`}>
              {server.generation}
            </span>
            {server.generationYear && (
              <span className="text-[9px] text-muted-foreground">· {server.generationYear}</span>
            )}
          </div>

          {/* Model name */}
          <h3 className="font-display text-sm font-bold leading-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors sm:text-base">
            <Link
              href={`/servers/${server.slug}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-inset"
            >
              {server.model}
            </Link>
          </h3>

          {/* Description */}
          <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed flex-1">
            {server.description}
          </p>

          {(server.condition || server.stock !== null) && (
            <p className="mt-2 text-[10px] font-medium text-muted-foreground">
              {[
                server.condition,
                server.stock === null ? null : server.stock > 0 ? "In stock" : "Out of stock",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}

          {/* Key specs chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {server.sockets !== null && (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Cpu className="size-2.5" />
                {server.sockets}× socket
              </span>
            )}
            {server.ram && (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <MemoryStick className="size-2.5" />
                {server.ram.split(" ")[0]}
              </span>
            )}
            {server.dimmSlots !== null && (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <HardDrive className="size-2.5" />
                {server.dimmSlots}× DIMM
              </span>
            )}
          </div>

          {/* CTA */}
          <div className="mt-3 space-y-2 border-t border-border/50 pt-2.5">
            <div className="relative z-10">
              {server.id && server.stock !== 0 ? (
                <AddToOrder
                  kind="server"
                  id={server.id}
                  path={`/servers/${server.slug}`}
                  className="h-11 w-full text-xs"
                />
              ) : (
                <QuoteButton
                  name={server.model}
                  path={`/servers/${server.slug}`}
                  className="h-11 w-full px-2 text-xs"
                />
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <a
                href={whatsappWith(
                  contact,
                  quoteMessage(server.model, `${company.website}/servers/${server.slug}`),
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Ask about ${server.model} on WhatsApp`}
                className="relative z-10 inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1.5 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
              >
                WhatsApp
              </a>
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
              >
                View Details
                <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION HEADER
// ═══════════════════════════════════════════════════════════════════
function SectionHeader({
  brand,
  logo,
  count,
  subtitle,
}: {
  brand: string;
  logo: StaticImageData;
  count: number;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
        <Image src={logo} alt={brand} className="h-8 w-auto object-contain" />
      </div>
      <div>
        <h2 className="font-display text-xl font-bold sm:text-2xl lg:text-3xl">
          {brand} <span className="text-gradient">Servers</span>
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          {subtitle} &nbsp;·&nbsp;{" "}
          <span className="font-medium text-foreground">{count} models</span>
        </p>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// FORM FACTOR TAB
// ═══════════════════════════════════════════════════════════════════
function FormFactorTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
        active
          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
          : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {label}
      <span
        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
          active
            ? "bg-black/20 text-primary-foreground dark:bg-primary-foreground/20"
            : "bg-background text-muted-foreground"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════
export function ServerCatalog({
  servers,
  contact,
}: {
  servers: CatalogServer[];
  contact: Contact;
}) {
  const hpeServers = servers.filter((s) => s.brand === "hpe");
  const dell = servers.filter((s) => s.brand === "dell");
  const dellFeatured = dell.filter((s) => s.category === "featured-2u");
  const dell1UServers = dell.filter((s) => s.category === "1u");
  const dell2UServers = dell.filter((s) => s.category === "2u");
  const dell4UServers = dell.filter((s) => s.category === "4u");
  const [brandFilter, setBrandFilter] = useState<"all" | "dell" | "hpe">("all");
  const [dellFormFactor, setDellFormFactor] = useState<"all" | "1u" | "2u" | "4u">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Dell servers: featured + categorised
  const dellAllFeatured = dellFeatured;
  const dellAll1U = dell1UServers;
  const dellAll2U = dell2UServers;
  const dellAll4U = dell4UServers;

  const matchSearch = (list: CatalogServer[]) => {
    const query = searchQuery.toLowerCase();
    if (!query) return list;
    return list.filter(
      (s) => s.model.toLowerCase().includes(query) || s.shortModel.toLowerCase().includes(query),
    );
  };
  const filteredDell1U = matchSearch(dellAll1U);
  const filteredDell2U = matchSearch(dellAll2U);
  const filteredDell4U = matchSearch(dellAll4U);
  const filteredHpe = matchSearch(hpeServers);

  const totalDell =
    dellFeatured.length + dell1UServers.length + dell2UServers.length + dell4UServers.length;

  const showDell = brandFilter === "all" || brandFilter === "dell";
  const showHpe = brandFilter === "all" || brandFilter === "hpe";

  // Which Dell sections to show based on form factor filter
  const showFeatured = dellFormFactor === "all" || dellFormFactor === "2u";
  const show1U = dellFormFactor === "all" || dellFormFactor === "1u";
  const show2U = dellFormFactor === "all" || dellFormFactor === "2u";
  const show4U = dellFormFactor === "all" || dellFormFactor === "4u";

  return (
    <ContactContext.Provider value={contact}>
      <>
        {/* ═══ COMPACT HERO ═══ */}
        <section className="relative overflow-hidden bg-gradient-to-br from-hero via-hero/95 to-hero/85 py-8 sm:py-10">
          <div className="grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <Badge className="border-primary/30 bg-primary/20 text-[10px] font-semibold uppercase tracking-widest text-primary sm:text-xs mb-3">
                <Server className="mr-1.5 size-3.5" />
                Server Catalog
              </Badge>
              <h1 className="font-display text-2xl font-bold text-hero-foreground sm:text-3xl lg:text-4xl xl:text-5xl leading-tight">
                HPE &amp; Dell <span className="text-gradient">Server Catalog</span>
              </h1>
              <p className="mt-3 text-sm text-hero-muted sm:text-base max-w-2xl">
                Complete catalog of HPE ProLiant and Dell PowerEdge servers — supply, deployment,
                firmware lifecycle and 24/7 SLA support across Pakistan.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-hero-muted">
                {[
                  { icon: Layers, label: `${hpeServers.length} HPE ProLiant models` },
                  { icon: Server, label: `${totalDell} Dell PowerEdge models` },
                  { icon: ShieldCheck, label: "30-min SLA support" },
                  { icon: Zap, label: "Gen9 → Gen17 coverage" },
                ].map(({ icon: Icon, label }) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <Icon className="size-3.5 text-hero-accent" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══ STICKY FILTER BAR ═══ */}
        <div className="sticky top-[5.875rem] z-30 sm:top-[6.5rem] border-b border-border bg-background/90 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Brand filter */}
              <div className="flex items-center gap-1.5">
                <Filter className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground mr-1">Brand:</span>
                {(["all", "dell", "hpe"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setBrandFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      brandFilter === f
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {f === "all" ? "All" : f === "hpe" ? "HPE" : "Dell"}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <input
                  type="search"
                  placeholder="Search model e.g. R740, DL380..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 w-full rounded-lg border border-border bg-muted/40 pl-8 pr-3 text-xs outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12 space-y-16">
          {/* ═══════════════════════════════════════════════════════
            DELL SECTION
        ═══════════════════════════════════════════════════════ */}
          {showDell && (
            <section>
              <SectionHeader
                brand="Dell PowerEdge"
                logo={partnerDell}
                count={totalDell}
                subtitle="1U · 2U · 4U rack servers, 12th Gen through 17th Gen"
              />

              {/* Dell form factor sub-filter */}
              <div className="flex flex-wrap items-center gap-2 mb-8 p-3 rounded-xl bg-muted/30 border border-border/60">
                <span className="text-xs font-medium text-muted-foreground">Form Factor:</span>
                <FormFactorTab
                  label="All"
                  count={totalDell}
                  active={dellFormFactor === "all"}
                  onClick={() => setDellFormFactor("all")}
                />
                <FormFactorTab
                  label="1U Rack"
                  count={dell1UServers.length}
                  active={dellFormFactor === "1u"}
                  onClick={() => {
                    setDellFormFactor("1u");
                    setTimeout(
                      () =>
                        document
                          .getElementById("dell-1u")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                      80,
                    );
                  }}
                />
                <FormFactorTab
                  label="2U Rack"
                  count={dellFeatured.length + dell2UServers.length}
                  active={dellFormFactor === "2u"}
                  onClick={() => {
                    setDellFormFactor("2u");
                    setTimeout(
                      () =>
                        document
                          .getElementById("dell-2u")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                      80,
                    );
                  }}
                />
                <FormFactorTab
                  label="4U Rack"
                  count={dell4UServers.length}
                  active={dellFormFactor === "4u"}
                  onClick={() => {
                    setDellFormFactor("4u");
                    setTimeout(
                      () =>
                        document
                          .getElementById("dell-4u")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                      80,
                    );
                  }}
                />
              </div>

              {/* Featured 2U */}
              {showFeatured && (
                <div className="mb-10">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-px flex-1 bg-border" />
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary border border-primary/20">
                      Featured 2U Models
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {dellAllFeatured.map((server, i) => (
                      <ServerCard key={server.slug} server={server} index={i} />
                    ))}
                  </div>
                </div>
              )}

              {/* 1U Servers */}
              {show1U && (
                <div id="dell-1u" className="mb-10">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-px flex-1 bg-border" />
                    <span className="rounded-full bg-muted px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground border border-border">
                      1U Rack Servers — {filteredDell1U.length} models
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  {filteredDell1U.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredDell1U.map((server, i) => (
                        <ServerCard key={server.slug} server={server} index={i} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-sm text-muted-foreground py-8">
                      No 1U models match your search.
                    </p>
                  )}
                </div>
              )}

              {/* 2U Servers */}
              {show2U && (
                <div id="dell-2u" className="mb-10">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-px flex-1 bg-border" />
                    <span className="rounded-full bg-muted px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground border border-border">
                      2U Rack Servers — {filteredDell2U.length} models
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  {filteredDell2U.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredDell2U.map((server, i) => (
                        <ServerCard key={server.slug} server={server} index={i} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-sm text-muted-foreground py-8">
                      No 2U models match your search.
                    </p>
                  )}
                </div>
              )}

              {/* 4U Servers */}
              {show4U && (
                <div id="dell-4u">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="h-px flex-1 bg-border" />
                    <span className="rounded-full bg-muted px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground border border-border">
                      4U Rack Servers — {filteredDell4U.length} models
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  {filteredDell4U.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredDell4U.map((server, i) => (
                        <ServerCard key={server.slug} server={server} index={i} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-sm text-muted-foreground py-8">
                      No 4U models match your search.
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* ═══════════════════════════════════════════════════════
            HPE SECTION
        ═══════════════════════════════════════════════════════ */}
          {showHpe && (
            <section>
              <SectionHeader
                brand="HPE ProLiant"
                logo={partnerHp}
                count={hpeServers.length}
                subtitle="DL380 series — Gen9 through Gen12"
              />

              {/* Generation timeline indicator */}
              <div className="mb-6 flex flex-wrap items-center gap-y-2">
                {hpeServers.map((s, i) => (
                  <div key={s.slug} className="flex items-center shrink-0">
                    <div className="rounded-full bg-[#01A982]/10 border border-[#01A982]/30 px-3 py-1 text-[10px] font-bold text-[#00755A] dark:text-[#01A982]">
                      {s.generation}
                    </div>
                    {i < hpeServers.length - 1 && (
                      <ChevronRight className="size-3.5 text-muted-foreground/50 mx-0.5" />
                    )}
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {filteredHpe.map((server, i) => (
                  <ServerCard key={server.slug} server={server} index={i} />
                ))}
              </div>

              {filteredHpe.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No HPE models match your search.
                </p>
              )}
            </section>
          )}

          {/* ═══ BOTTOM CTA ═══ */}
          <section className="relative rounded-2xl border border-hero-border bg-gradient-to-br from-hero to-hero/80 px-6 py-8 text-center overflow-hidden">
            <div
              className="grid-pattern absolute inset-0 opacity-10 rounded-2xl pointer-events-none"
              aria-hidden="true"
            />
            <Server className="mx-auto size-8 text-hero-accent mb-3" />
            <h2 className="font-display text-xl font-bold text-hero-foreground sm:text-2xl">
              Need a Quote or Technical Advice?
            </h2>
            <p className="mt-2 text-sm text-hero-muted max-w-xl mx-auto">
              Our certified HPE and Dell engineers will size the right server for your workload —
              virtualisation, database, AI, or HPC.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row justify-center gap-3">
              <Button asChild size="lg" className="glow-ring">
                <Link href="/contact#request">
                  Request Server Quote
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-hero-border text-hero-foreground hover:bg-hero-foreground/10"
              >
                <Link href="/sla">View SLA Cover</Link>
              </Button>
            </div>
          </section>
        </div>
      </>
    </ContactContext.Provider>
  );
}
