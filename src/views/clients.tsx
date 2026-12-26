"use client";
import { reveal } from "@/lib/reveal";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import hpePartnership from "@/assets/partners/hpe-partnership.jpeg";
import {
  Building2,
  MapPin,
  Search,
  ShieldCheck,
  ArrowRight,
  Users,
  Award,
  X as XIcon,
  TrendingUp,
  Clock,
  Handshake,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { clientCategories, offices, type ClientCategory } from "@/data/companyData";
import { FaqSection } from "@/components/marketing/faq-section";
import { CtaBand } from "@/components/marketing/cta-band";
import { PartnerLogo } from "@/components/marketing/partner-logo";
import { type Client, type Faq, type Partner } from "@/lib/public-data";
import type { Contact } from "@/lib/public-map";

// ═══════════════════════════════════════════════════════════════════
// CATEGORY DESCRIPTIONS
// ═══════════════════════════════════════════════════════════════════
const CATEGORY_DESCRIPTIONS: Record<ClientCategory, string> = {
  bfsi: "Banks, Islamic banks, microfinance, payment platforms and financial institutions running mission-critical infrastructure.",
  industrial:
    "Fertilizer, oil & gas, cement, FMCG, textile, technology and manufacturing groups with large distributed operations.",
  public:
    "Hospitals, universities, telecom operators and public institutions with compliance and continuity needs.",
};

// ═══════════════════════════════════════════════════════════════════
// SCROLL HELPER
// ═══════════════════════════════════════════════════════════════════
const scrollTo = (id: string) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

// ═══════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════
export function ClientsView({
  contact,
  faqs,
  partners,
  clients,
}: {
  contact: Contact;
  faqs: Faq[];
  partners: Partner[];
  clients: Client[];
}) {
  const [category, setCategory] = useState<ClientCategory>("bfsi");
  const [query, setQuery] = useState("");

  const visibleClients = useMemo(() => {
    const term = query.trim().toLowerCase();
    return clients.filter(
      (client) =>
        client.category === category && (!term || client.name.toLowerCase().includes(term)),
    );
  }, [clients, category, query]);

  const counts = useMemo(
    () =>
      clientCategories.map((cat) => ({
        ...cat,
        count: clients.filter((c) => c.category === cat.id).length,
      })),
    [clients],
  );

  const stats = [
    {
      icon: Users,
      value: `${clients.length}+`,
      label: "Enterprise Clients",
    },
    { icon: Building2, value: "8", label: "Industry Sectors" },
    { icon: Award, value: `${partners.length}`, label: "Global Partners" },
    { icon: MapPin, value: `${offices.length}`, label: "Nationwide Offices" },
  ];

  return (
    <>
      {/* ═══ HERO (compact top) ═══ */}
      <section className="view-hero py-12 sm:py-16 lg:py-20">
        <div className="grid-pattern absolute inset-0 opacity-25" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--primary)_0%,_transparent_60%)] opacity-10"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="space-y-5 text-center sm:space-y-6 lg:text-left hero-fade">
              <Badge className="border-primary/30 bg-primary/20 text-[10px] font-semibold uppercase tracking-widest text-primary sm:text-xs">
                <Users className="mr-1.5 size-3.5" aria-hidden="true" />
                Our Clientele
              </Badge>
              <h1 className="font-display text-3xl font-bold leading-tight text-hero-foreground sm:text-4xl lg:text-5xl xl:text-6xl">
                Trusted by Leading Enterprises Across{" "}
                <span className="text-gradient">Pakistan & Global Markets</span>
              </h1>
              <p className="mx-auto max-w-xl text-base text-hero-muted sm:text-lg lg:mx-0 lg:text-xl">
                A diversified client portfolio across financial services, industry, healthcare,
                education, telecommunications, and technology.
              </p>

              {/* Trust chips */}
              <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 pt-1 text-xs text-hero-muted sm:text-sm lg:justify-start">
                {[
                  { icon: ShieldCheck, label: "Multi-vendor certified" },
                  { icon: TrendingUp, label: "8 industry sectors" },
                  { icon: Handshake, label: "Long-term partnerships" },
                ].map(({ icon: Icon, label }) => (
                  <li key={label} className="inline-flex items-center gap-1.5">
                    <Icon className="size-3.5 text-hero-accent" aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4 lg:justify-start">
                <Button asChild size="lg" className="glow-ring w-full sm:w-auto">
                  <Link href="/contact#request">
                    Become a Client
                    <ArrowRight className="ml-2 size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-hero-border text-hero-foreground hover:bg-hero-foreground/10 sm:w-auto"
                  onClick={() => scrollTo("clientele")}
                >
                  View Clients
                </Button>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col items-center rounded-2xl border border-hero-border bg-hero-foreground/5 p-4 backdrop-blur-sm sm:p-6"
                  {...reveal({ scale: 0.94 })}
                >
                  <stat.icon className="size-6 text-hero-accent sm:size-8" aria-hidden="true" />
                  <p className="mt-2 font-display text-lg font-bold text-hero-foreground sm:mt-3 sm:text-2xl lg:text-3xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-center text-[10px] font-medium uppercase tracking-wider text-hero-muted sm:text-xs">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-primary/5 blur-3xl"
          aria-hidden="true"
        />
      </section>

      {/* ═══ PARTNERS (with logos) ═══ */}
      <section
        id="partners"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Partners
          </Badge>
          <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
            Strategic <span className="text-gradient">Technology Partners</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Certified alignment with the world&apos;s leading enterprise technology vendors.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
          {partners.map((partner, index) => (
            <div key={partner.name} {...reveal({ y: 18, delay: index * 0.05 })}>
              <Card className="glass-card h-full border border-border/60 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <PartnerLogo partner={partner} />
                    <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  </div>
                  <CardTitle className="mt-2 font-display text-lg sm:text-xl">
                    {partner.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge
                    variant="secondary"
                    className="border-primary/20 bg-primary/10 text-primary"
                  >
                    {partner.badge}
                  </Badge>
                  <p className="mt-3 text-sm text-muted-foreground">{partner.focus}</p>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ HPE PARTNERSHIP BANNER ═══ */}
      <section className="mx-auto max-w-4xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            Featured Partnership
          </span>
          <h2 className="mt-2 font-display text-xl font-bold sm:text-2xl">
            HPE With <span className="text-primary">AI Power Enterprises</span>
          </h2>
          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
            Certified technology alliance — enterprise servers, storage, hybrid cloud, and 24/7
            SLA-backed support across Pakistan.
          </p>
        </div>

        {/* Image wrapper — narrow + centered */}
        <div className="mx-auto mt-6 max-w-md sm:max-w-lg">
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xl">
            <Image
              src={hpePartnership}
              sizes="(max-width: 1024px) 100vw, 896px"
              alt="Hewlett Packard Enterprise and AI Power Enterprises — Technology Partnership"
              className="h-auto w-full object-cover"
              width={800}
              height={533}
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>

      {/* ═══ CLIENTS ═══ */}
      <section
        id="clientele"
        className="scroll-mt-20 border-t border-border bg-card/30 py-9 sm:py-12 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">
              Clientele
            </Badge>
            <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
              Selected <span className="text-gradient">Enterprise Clients</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Organisations that trust us with their critical IT environments.
            </p>
          </div>

          {/* Category descriptions shown below tabs — better UX */}
          <p className="mx-auto mt-4 max-w-2xl text-center text-sm text-muted-foreground">
            {CATEGORY_DESCRIPTIONS[category]}
          </p>

          <div className="mt-6 flex flex-col gap-4 sm:mt-8 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Client category"
              className="flex w-full flex-wrap justify-center gap-2 sm:justify-start lg:w-auto"
            >
              {counts.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={category === tab.id}
                  data-state={category === tab.id ? "active" : "inactive"}
                  onClick={() => setCategory(tab.id as ClientCategory)}
                  className="group inline-flex items-center justify-center font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none rounded-full border border-border px-3 py-2 text-xs transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md sm:px-4 sm:text-sm"
                >
                  {tab.label}
                  <span className="ml-1.5 rounded-full bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground group-data-[state=active]:bg-black/20 group-data-[state=active]:text-primary-foreground dark:group-data-[state=active]:bg-white/30">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clients…"
                aria-label="Search clients"
                className="border-border/60 pl-9 pr-9 focus:border-primary"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                  aria-label="Clear search"
                >
                  <XIcon className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Client cards grid */}
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleClients.map((client) => (
              <li
                key={client.name}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md animate-in fade-in duration-300 slide-in-from-bottom-3"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                  <Building2
                    className="size-4 shrink-0 text-primary transition-transform group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span className="truncate">{client.name}</span>
                </span>
                <Badge variant="secondary" className="shrink-0 bg-muted/50 text-[10px]">
                  {client.tag}
                </Badge>
              </li>
            ))}
          </ul>

          {visibleClients.length === 0 && (
            <p className="mt-8 text-center text-sm text-muted-foreground animate-in fade-in duration-300">
              No clients match{" "}
              <span className="font-medium text-foreground">&ldquo;{query}&rdquo;</span> in this
              category.
            </p>
          )}

          <div className="mt-6 text-center text-xs text-muted-foreground sm:text-sm">
            Showing <span className="font-semibold text-foreground">{visibleClients.length}</span>{" "}
            of{" "}
            <span className="font-semibold text-foreground">
              {clients.filter((c) => c.category === category).length}
            </span>{" "}
            clients in this category
          </div>
        </div>
      </section>

      {/* ═══ WHY CLIENTS CHOOSE US ═══ */}
      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Why AI Power
          </Badge>
          <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
            Why Enterprises <span className="text-gradient">Choose Us</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Long-term partnerships built on engineering discipline and contractual accountability.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: "Multi-Vendor Certified",
              desc: "Microsoft, Red Hat, Cisco, HPE, Dell and Fujitsu trained engineering teams.",
            },
            {
              icon: TrendingUp,
              title: "8 Industry Sectors",
              desc: "Deep expertise across BFSI, industrial, healthcare, education, telecom and public sector.",
            },
            {
              icon: Clock,
              title: "30-Min SLA",
              desc: "Contractual response commitment for mission-critical environments, 24/7 × 365.",
            },
            {
              icon: Handshake,
              title: "Long-Term Focus",
              desc: "Preventive, proactive support designed for relationships that last years, not deals.",
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className="rounded-xl border border-border bg-card p-6 text-center shadow-sm transition-all hover:border-primary/30 hover:shadow-lg"
              {...reveal({ y: 14, delay: idx * 0.05 })}
            >
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <item.icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-3 font-display text-base font-semibold sm:text-lg">{item.title}</h3>
              <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ NATIONWIDE COVERAGE ═══ */}
      <section
        id="coverage"
        className="scroll-mt-20 border-t border-border bg-card/30 py-9 sm:py-12 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">
              Footprint
            </Badge>
            <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
              Nationwide <span className="text-gradient">Support Infrastructure</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Three offices delivering onsite intervention across Pakistan.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
            {offices.map((office, index) => (
              <div
                key={office.city}
                className="glass-card rounded-xl border border-border/60 p-5 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                {...reveal({ scale: 0.96, delay: index * 0.04 })}
              >
                <MapPin className="mx-auto size-5 text-primary" aria-hidden="true" />
                <p className="mt-3 font-display text-lg font-semibold">{office.city}</p>
                <p className="text-sm text-muted-foreground">{office.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FaqSection
        items={faqs}
        title="Common"
        intro="Quick answers about our client portfolio and partnerships."
      />

      <CtaBand
        title="Ready to Join Our Trusted Clientele?"
        text="Let's discuss how our enterprise IT solutions can support your organisation."
        primary={{ href: "/contact#request", label: "Get in Touch" }}
        secondary={{ href: "/services", label: "Explore Services" }}
        contact={contact}
      />
    </>
  );
}
