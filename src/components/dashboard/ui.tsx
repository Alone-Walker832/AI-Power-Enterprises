import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { LicenseState } from "@/lib/admin/format";
import {
  INVOICE_STATUS_LABELS,
  PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  type InvoiceStatus,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/dashboard/shared";
import { cn } from "@/lib/utils";

export function PageTitle({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold break-words">{title}</h1>
        {intro && <p className="mt-0.5 text-sm text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-primary"
    >
      <ArrowLeft className="size-4" aria-hidden="true" /> {children}
    </Link>
  );
}

export function StatCard({
  href,
  icon: Icon,
  label,
  value,
  note,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <Link href={href} className="surface-card flex min-w-0 flex-col gap-2 p-4 sm:p-5">
      <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </span>
      <span className="font-display text-2xl font-bold break-words tabular-nums">{value}</span>
      {note && <span className="text-xs text-muted-foreground">{note}</span>}
    </Link>
  );
}

const TONES = {
  good: "border-emerald-500/50 bg-emerald-500/10",
  warn: "border-amber-500/60 bg-amber-500/10",
  bad: "border-destructive/40 bg-destructive/10",
  info: "border-primary/40 bg-primary/10",
  quiet: "border-border bg-muted/60",
} as const;

/** A state in words; the colour is only a second cue. */
export function Pill({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap text-foreground",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

const TICKET_TONES = {
  open: "info",
  in_progress: "info",
  waiting_customer: "warn",
  resolved: "good",
  closed: "quiet",
} as const;

export const TicketStatusPill = ({ status }: { status: TicketStatus }) => (
  <Pill tone={TICKET_TONES[status]}>{TICKET_STATUS_LABELS[status]}</Pill>
);

export const PriorityPill = ({ priority }: { priority: TicketPriority }) => (
  <Pill tone={priority === "critical" ? "bad" : priority === "high" ? "warn" : "quiet"}>
    {PRIORITY_LABELS[priority]} priority
  </Pill>
);

const INVOICE_TONES = { draft: "quiet", issued: "warn", paid: "good", void: "quiet" } as const;

export const InvoiceStatusPill = ({ status }: { status: InvoiceStatus }) => (
  <Pill tone={INVOICE_TONES[status]}>{INVOICE_STATUS_LABELS[status]}</Pill>
);

export const LICENSE_TONES: Record<LicenseState, keyof typeof TONES> = {
  active: "good",
  expiring: "warn",
  expired: "bad",
  revoked: "quiet",
};
