"use client";

import { reveal } from "@/lib/reveal";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { type LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  Clock,
  LifeBuoy,
  Wrench,
  ShieldCheck,
  ArrowRight,
  Database,
  Camera,
  Wifi,
  ShoppingBag,
  Settings,
  Briefcase,
  Activity,
  BookOpen,
  Server,
  Network,
  HardDrive,
  Cloud,
  Lock,
  MapPin,
  PhoneCall,
  MessageCircle,
  Mail,
  Sparkles,
  Users,
  Zap,
  Headset,
  Award,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  serviceSections,
  slaDeliverables,
  slaModels,
  slaParameters,
  technologyPortfolio,
  managedServices,
  consultancyServices,
  disasterRecovery,
  partners,
  services,
  company,
  whatsappLink,
  telLink,
} from "@/data/companyData";
import { servicesFaqs } from "@/content/services";

// ═══════════════════════════════════════════════════════════════════
// ICON MAPPING
// ═══════════════════════════════════════════════════════════════════
const iconMap: Record<string, LucideIcon> = {
  Database,
  Camera,
  Wifi,
  ShoppingBag,
  Settings,
  Briefcase,
  Activity,
  BookOpen,
  Server,
  Network,
  HardDrive,
  Cloud,
  Lock,
};

const getIcon = (name?: string): LucideIcon => (name && iconMap[name]) || Settings;

// ═══════════════════════════════════════════════════════════════════
// STICKY SUB-NAV SECTIONS
// ═══════════════════════════════════════════════════════════════════
const sectionNav = [
  { id: "sla", label: "SLA Framework" },
  { id: "services", label: "Service Lines" },
  { id: "catalog", label: "Service Catalog" },
  { id: "technology", label: "Technology Stack" },
  { id: "managed", label: "Managed & Consultancy" },
  { id: "partners", label: "Partners" },
];

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════
function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ═══════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════
function ServiceCard({ section }: { section: (typeof serviceSections)[0] }) {
  const Icon = getIcon(section.icon);
  return (
    <div
      className="group relative overflow-hidden rounded-xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl sm:p-6"
      {...reveal({ y: 20 })}
    >
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-semibold">{section.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{section.summary}</p>
          <ul className="mt-3 space-y-1.5 text-left">
            {section.items.slice(0, 4).map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
            {section.items.length > 4 && (
              <li className="pl-5 text-sm font-medium text-primary">
                + {section.items.length - 4} more
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════
export function ServicesView() {
  const slaIcons: LucideIcon[] = [Clock, LifeBuoy, Wrench, CheckCircle2];
  const [activeSection, setActiveSection] = useState("sla");

  // Track active section for sticky sub-nav
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { threshold: 0.3 },
    );
    sectionNav.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* ═══ STICKY SUB-NAV (lg only) ═══ */}
      <nav
        aria-label="Section navigation"
        className="sticky top-0 z-30 hidden border-b border-border/40 bg-background/80 backdrop-blur-md lg:block"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ul className="flex gap-6 overflow-x-auto py-3 text-sm font-medium">
            {sectionNav.map((item) => (
              <li key={item.id} className="shrink-0">
                <button
                  onClick={() => scrollToSection(item.id)}
                  className={`whitespace-nowrap transition-colors hover:text-primary ${
                    activeSection === item.id
                      ? "border-b-2 border-primary pb-1 text-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* ═══ 1. HERO (compact top) ═══ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-hero via-hero/95 to-hero/80 py-9 sm:py-12 lg:py-14">
        <div className="grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--primary)_0%,_transparent_70%)] opacity-10"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
            <div
              style={{ "--fade-to": 0.7 } as React.CSSProperties}
              className="space-y-5 text-center sm:space-y-6 lg:text-left hero-fade"
            >
              <Badge className="border-primary/30 bg-primary/20 text-[10px] font-semibold uppercase tracking-widest text-primary sm:text-xs">
                Enterprise IT Services
              </Badge>
              <h1 className="font-display text-3xl font-bold leading-tight text-hero-foreground sm:text-4xl lg:text-5xl xl:text-6xl">
                Managed IT & <span className="text-gradient">SLA-Backed Support</span>
              </h1>
              <p className="mx-auto max-w-xl text-base text-hero-muted sm:text-lg lg:mx-0 lg:text-xl">
                From mission-critical infrastructure to IP surveillance, networking, and licensing —
                delivered by certified engineers nationwide with a 30-minute SLA.
              </p>

              {/* Trust chips */}
              <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 pt-1 text-xs text-hero-muted sm:text-sm lg:justify-start">
                {[
                  { icon: Clock, label: "30-min SLA response" },
                  { icon: ShieldCheck, label: "24/7 × 365 support" },
                  { icon: MapPin, label: "3 offices nationwide" },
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
                    Request a Quote
                    <ArrowRight className="ml-2 size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-hero-border text-hero-foreground hover:bg-hero-foreground/10 sm:w-auto"
                  onClick={() => scrollToSection("sla")}
                >
                  View SLA
                </Button>
              </div>
            </div>

            {/* Right — service preview tiles */}
            <div className="grid grid-cols-2 gap-3">
              {serviceSections.slice(0, 4).map((section) => {
                const Icon = getIcon(section.icon);
                return (
                  <div
                    key={section.id}
                    className="rounded-xl border border-hero-border/60 bg-hero-foreground/5 p-3 backdrop-blur-sm transition-all hover:bg-hero-foreground/10 sm:p-4 transition-transform duration-300 hover:scale-[1.03]"
                  >
                    <Icon className="size-5 text-hero-accent sm:size-6" aria-hidden="true" />
                    <h2 className="mt-1.5 text-xs font-semibold text-hero-foreground sm:text-sm">
                      {section.title.split(" ").slice(0, 2).join(" ")}
                    </h2>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-hero-muted sm:text-xs">
                      {section.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 2. SLA FRAMEWORK ═══ */}
      <section
        id="sla"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            SLA Framework
          </Badge>
          <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
            Clear, Measurable <span className="text-gradient">Service Parameters</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Backed by onsite intervention and spare parts availability — always.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {slaParameters.map((parameter, index) => {
            const Icon = slaIcons[index % slaIcons.length]!;
            return (
              <div key={parameter.label} {...reveal({ y: 18, delay: index * 0.06 })}>
                <Card className="glass-card h-full border border-border/60 shadow-sm transition-all hover:shadow-lg">
                  <CardHeader>
                    <Icon className="size-6 text-primary" aria-hidden="true" />
                    <CardTitle className="text-base font-semibold">{parameter.label}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {parameter.value}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>

        {/* SLA Models */}
        <div className="mt-10 grid gap-6 sm:mt-12 lg:grid-cols-2">
          {slaModels.map((model, idx) => (
            <div key={model.title} {...reveal({ y: 20, delay: idx * 0.1 })}>
              <Card className="h-full border border-border/60 shadow-sm transition-all hover:shadow-lg">
                <CardHeader>
                  <Badge className="w-fit border-primary/20 bg-primary/10 text-primary hover:bg-primary/20">
                    {model.coverage}
                  </Badge>
                  <CardTitle className="font-display text-xl sm:text-2xl">{model.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {model.points.map((point) => (
                      <li key={point} className="flex gap-2 text-sm text-muted-foreground">
                        <CheckCircle2
                          className="mt-0.5 size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>

        {/* Core Deliverables */}
        <div className="mt-10 sm:mt-12">
          <h3 className="text-center font-display text-lg font-semibold sm:text-xl">
            Core SLA Deliverables
          </h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {slaDeliverables.map((deliverable) => (
              <li
                key={deliverable}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium shadow-sm transition-all hover:shadow-md"
                {...reveal({ scale: 0.95 })}
              >
                <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {deliverable}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══ 3. SERVICE LINES ═══ */}
      <section
        id="services"
        className="scroll-mt-20 border-t border-border bg-card/30 py-9 sm:py-12 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">
              Expertise
            </Badge>
            <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
              Comprehensive <span className="text-gradient">Service Portfolio</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              End-to-end IT solutions from infrastructure to managed support.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:mt-10 md:grid-cols-2">
            {serviceSections.map((section) => (
              <ServiceCard key={section.id} section={section} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <Button asChild variant="outline" size="lg">
              <Link href="/contact#request">
                Discuss Your Requirements
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ═══ 4. SERVICE CATALOG (NEW — links to individual pages) ═══ */}
      <section
        id="catalog"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Explore in Detail
          </Badge>
          <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
            Individual <span className="text-gradient">Service Pages</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Dive deep into each service line — capabilities, deliverables and SLA alignment.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, idx) => {
            const Icon = getIcon(service.icon);
            return (
              <div key={service.slug} {...reveal({ y: 16, delay: idx * 0.04 })}>
                <Link
                  href={service.path}
                  className="group flex h-full flex-col rounded-xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                >
                  <span className="inline-flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold group-hover:text-primary">
                    {service.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">
                    {service.summary}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Explore
                    <ArrowRight
                      className="size-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* ═══ 5. TECHNOLOGY PORTFOLIO ═══ */}
      <section
        id="technology"
        className="scroll-mt-20 border-t border-border bg-card/30 py-9 sm:py-12 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">
              Technology Stack
            </Badge>
            <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
              Full <span className="text-gradient">Technology Portfolio</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Over 14 core technology areas supported by our engineering teams.
            </p>
          </div>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {technologyPortfolio.map((item, idx) => (
              <li
                key={item}
                className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium shadow-sm transition-all hover:shadow-md"
                {...reveal({ y: 10, delay: idx * 0.02 })}
              >
                <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══ 6. MANAGED SERVICES & CONSULTANCY ═══ */}
      <section
        id="managed"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      >
        {/* Section header */}
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Managed & Consultancy
          </Badge>
          <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
            Operational <span className="text-gradient">& Advisory</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Day-to-day IT operations management and strategic guidance.
          </p>
        </div>

        {/* ─── Two Premium Cards ─── */}
        <div className="mt-8 grid gap-6 sm:mt-10 lg:grid-cols-2 lg:gap-8">
          {/* Card 1 — Managed Services */}
          <div
            className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xl"
            {...reveal({ y: 20 })}
          >
            {/* Top gradient accent bar */}
            <div
              className="h-1 w-full bg-gradient-to-r from-primary via-primary/60 to-primary/10"
              aria-hidden="true"
            />
            {/* Soft background glow */}
            <div
              className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-primary/5 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative p-6 sm:p-7">
              {/* Header */}
              <div className="flex items-start gap-4">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                  <Settings className="size-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold sm:text-2xl">Managed Services</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    End-to-end IT operations managed by certified engineers.
                  </p>
                </div>
              </div>

              {/* Divider */}
              <div
                className="mt-5 h-px w-full bg-gradient-to-r from-border via-border/60 to-transparent"
                aria-hidden="true"
              />

              {/* Items grid — 1 col mobile, 2 col inside card on lg */}
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {managedServices.map((item) => (
                  <li
                    key={item}
                    className="group/item flex items-start gap-2.5 rounded-lg border border-transparent px-2 py-2 transition-all hover:border-primary/20 hover:bg-primary/5"
                  >
                    <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary transition-all group-hover/item:bg-primary group-hover/item:text-primary-foreground">
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                    </span>
                    <span className="text-sm leading-snug text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Card 2 — Consultancy */}
          <div
            className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xl"
            {...reveal({ y: 20, delay: 0.1 })}
          >
            <div
              className="h-1 w-full bg-gradient-to-r from-primary via-primary/60 to-primary/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-primary/5 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative p-6 sm:p-7">
              {/* Header */}
              <div className="flex items-start gap-4">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                  <Briefcase className="size-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold sm:text-2xl">Consultancy</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Strategic planning, architecture and knowledge transfer.
                  </p>
                </div>
              </div>

              <div
                className="mt-5 h-px w-full bg-gradient-to-r from-border via-border/60 to-transparent"
                aria-hidden="true"
              />

              <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {consultancyServices.map((item) => (
                  <li
                    key={item}
                    className="group/item flex items-start gap-2.5 rounded-lg border border-transparent px-2 py-2 transition-all hover:border-primary/20 hover:bg-primary/5"
                  >
                    <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary transition-all group-hover/item:bg-primary group-hover/item:text-primary-foreground">
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                    </span>
                    <span className="text-sm leading-snug text-muted-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ─── Disaster Recovery — premium band ─── */}
        <div
          className="relative mt-6 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/5 p-6 shadow-sm sm:mt-8 sm:p-8"
          {...reveal({ y: 20, delay: 0.15 })}
        >
          <div
            className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-primary/8 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            {/* Header */}
            <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:text-left">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
                <Activity className="size-6" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-xl font-bold sm:text-2xl">
                  Disaster Recovery & Business Continuity
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Keep critical systems running — and recover them fast — with tested continuity
                  plans.
                </p>
              </div>
            </div>

            {/* Items grid */}
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {disasterRecovery.map((item, idx) => (
                <li
                  key={item}
                  className="group/dr flex items-start gap-3 rounded-xl border border-border/70 bg-background/50 p-3.5 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:shadow-md sm:p-4"
                  {...reveal({ y: 10, delay: idx * 0.05 })}
                >
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover/dr:bg-primary group-hover/dr:text-primary-foreground">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ═══ 7. PARTNERS (with logos) ═══ */}
      <section
        id="partners"
        className="scroll-mt-20 border-t border-border bg-card/30 py-9 sm:py-12 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">
              Technology Alliances
            </Badge>
            <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
              Strategic <span className="text-gradient">Partners</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Certified alignment with the world&apos;s leading enterprise technology vendors.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {partners.map((partner) => (
              <div
                key={partner.name}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
              >
                <Image
                  src={partner.logo}
                  alt={`${partner.name} — technology partner`}
                  className="h-8 w-auto object-contain opacity-80 dark:opacity-90"
                  loading="lazy"
                  decoding="async"
                  width={80}
                  height={32}
                />
                <p className="text-[10px] font-medium text-muted-foreground sm:text-xs">
                  {partner.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 8. WHY AI POWER ENTERPRISES (NEW) ═══ */}
      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            Why AI Power
          </Badge>
          <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
            What Sets Us <span className="text-gradient">Apart</span>
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Enterprise engineering discipline combined with nationwide responsiveness.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Users,
              title: "Certified Engineers",
              desc: "100+ skilled IT professionals across enterprise platforms — trained, certified, and field-tested.",
            },
            {
              icon: Zap,
              title: "30-Minute Response",
              desc: "Contractual SLA with guaranteed initial response, 24 hours a day, 7 days a week.",
            },
            {
              icon: Headset,
              title: "Nationwide Presence",
              desc: "Head Office in Karachi plus offices in Islamabad and Lahore — onsite intervention wherever you operate.",
            },
            {
              icon: Award,
              title: "Multi-Vendor Expertise",
              desc: "Deep alignment with Microsoft, Red Hat, HPE, Dell, Cisco and Fujitsu technologies.",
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

      {/* ═══ 9. FAQ ═══ */}
      <section className="border-t border-border bg-card/30 py-9 sm:py-12 lg:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">
              FAQ
            </Badge>
            <h2 className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
              Frequently Asked <span className="text-gradient">Questions</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Common questions about our services, SLA, and coverage.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {servicesFaqs.map((faq, index) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-border bg-card shadow-sm transition-all hover:border-primary/30 hover:shadow-md [&_summary::-webkit-details-marker]:hidden"
                {...reveal({ y: 10, delay: index * 0.04 })}
              >
                <summary className="flex cursor-pointer items-start justify-between gap-3 p-4 sm:p-5">
                  <h3 className="text-left text-sm font-semibold sm:text-base">{faq.question}</h3>
                  <span
                    className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  >
                    <svg
                      className="size-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </span>
                </summary>
                <div className="border-t border-border/60 px-4 pb-4 pt-3 text-sm text-muted-foreground sm:px-5 sm:pb-5">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 10. FINAL CTA + CONTACT STRIP ═══ */}
      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="hero-surface relative overflow-hidden rounded-2xl border border-hero-border px-5 py-10 text-center sm:px-10 sm:py-12">
          <div className="grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <Sparkles className="mx-auto size-8 text-hero-accent" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl font-bold text-hero-foreground sm:text-2xl lg:text-3xl xl:text-4xl">
              Ready to Secure Your Infrastructure?
            </h2>
            <p className="mt-3 text-sm text-hero-muted sm:text-base">
              Talk to our engineering team about servers, CCTV, networking, licensing and 30-minute
              SLA support — nationwide across Pakistan.
            </p>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="glow-ring w-full sm:w-auto">
                <Link href="/contact#request">
                  Request a Quote
                  <ArrowRight className="ml-2 size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full border-hero-border text-hero-foreground hover:bg-hero-foreground/10 sm:w-auto"
              >
                <Link href="/sla">View SLA Details</Link>
              </Button>
            </div>

            {/* Contact strip */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-xs text-hero-muted sm:text-sm">
              <a
                href={telLink()}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-hero-accent"
                aria-label={`Call ${company.phone}`}
              >
                <PhoneCall className="size-3.5" aria-hidden="true" />
                {company.phone}
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-hero-accent"
                aria-label="Chat on WhatsApp"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={`mailto:${company.emails.sales}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-hero-accent"
                aria-label={`Email ${company.emails.sales}`}
              >
                <Mail className="size-3.5" aria-hidden="true" />
                {company.emails.sales}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
