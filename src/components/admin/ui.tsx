/** Presentational pieces of the dashboard. Server components: they ship no JavaScript. */
import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Inbox, Search } from "lucide-react";
import type { ReactNode } from "react";
import { inputClass } from "@/components/admin/input-class";
import { Button } from "@/components/ui/button";
import { label as humanize } from "@/lib/admin/format";
import type { Option } from "@/lib/admin/fields";
import { cn } from "@/lib/utils";

export const PAGE_SIZE = 20;

export function PageHeader({
  title,
  description,
  back,
  children,
}: {
  title: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            prefetch={false}
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            {back.label}
          </Link>
        )}
        <h1 className="font-display text-2xl font-bold break-words">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-5",
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-display text-base font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <Inbox className="size-8 text-muted-foreground/60" aria-hidden="true" />
      <p className="font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

const TONES: Record<string, string> = {
  good: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  warn: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  bad: "bg-red-500/15 text-red-700 dark:text-red-300",
  info: "bg-primary/15 text-primary",
  quiet: "bg-muted text-muted-foreground",
};

const STATUS_TONES: Record<string, keyof typeof TONES> = {
  published: "good",
  completed: "good",
  paid: "good",
  resolved: "good",
  active: "good",
  draft: "warn",
  pending_approval: "warn",
  payment_pending: "warn",
  waiting_customer: "warn",
  expiring: "warn",
  new: "info",
  open: "info",
  contacted: "info",
  approved: "info",
  processing: "info",
  in_progress: "info",
  issued: "warn",
  void: "bad",
  cancelled: "bad",
  blocked: "bad",
  expired: "bad",
  revoked: "bad",
  spam: "bad",
  critical: "bad",
  high: "warn",
};

export function Badge({
  tone = "quiet",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export const StatusBadge = ({ value }: { value: string }) => (
  <Badge tone={STATUS_TONES[value] ?? "quiet"}>{humanize(value)}</Badge>
);

export function StockBadge({ stock }: { stock: number | null }) {
  if (stock === null) return <Badge>Not counted</Badge>;
  return <Badge tone={stock === 0 ? "bad" : stock < 5 ? "warn" : "good"}>{stock}</Badge>;
}

/** A table that scrolls sideways on a narrow screen instead of squashing its columns. */
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:-mx-5">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead>
          <tr className="border-b border-border/70 text-xs text-muted-foreground uppercase">
            {head.map((name) => (
              <th key={name} scope="col" className="px-4 py-2 font-semibold sm:px-5">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">{children}</tbody>
      </table>
    </div>
  );
}

export const Cell = ({ children, className }: { children: ReactNode; className?: string }) => (
  <td className={cn("px-4 py-3 align-middle sm:px-5", className)}>{children}</td>
);

export function RowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="font-semibold text-primary hover:underline">
      {children}
    </Link>
  );
}

export interface FilterSpec {
  name: string;
  label: string;
  options: Option[];
}

/** Search and filters. A plain GET form, so a filtered list can be bookmarked and shared. */
export function FilterBar({
  action,
  values,
  search,
  filters = [],
  children,
}: {
  action: string;
  values: Record<string, string | undefined>;
  search?: string;
  filters?: FilterSpec[];
  children?: ReactNode;
}) {
  const filtered = Object.entries(values).some(([key, value]) => key !== "page" && value);
  return (
    <Form action={action} prefetch={false} className="flex flex-wrap items-end gap-2">
      {search && (
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">{search}</span>
          <Search
            className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            key={values["q"] ?? ""}
            defaultValue={values["q"] ?? ""}
            placeholder={search}
            className={cn(inputClass, "pl-9")}
          />
        </label>
      )}
      {filters.map((filter) => (
        <label key={filter.name} className="min-w-36">
          <span className="sr-only">{filter.label}</span>
          <select
            name={filter.name}
            key={values[filter.name] ?? ""}
            defaultValue={values[filter.name] ?? ""}
            className={inputClass}
          >
            <option value="">{filter.label}: all</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      {children}
      <Button type="submit" variant="secondary" className="h-10 rounded-xl">
        Apply
      </Button>
      {filtered && (
        <Button asChild variant="ghost" className="h-10 rounded-xl">
          <Link href={action} prefetch={false}>
            Clear
          </Link>
        </Button>
      )}
    </Form>
  );
}

export function Pagination({
  action,
  values,
  page,
  total,
  size = PAGE_SIZE,
}: {
  action: string;
  values: Record<string, string | undefined>;
  page: number;
  total: number;
  size?: number;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  const href = (to: number) => {
    const query = new URLSearchParams(
      Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1])),
    );
    query.set("page", String(to));
    return `${action}?${query}`;
  };
  const step = (to: number, name: string, enabled: boolean, icon: ReactNode) =>
    enabled ? (
      <Button asChild variant="outline" size="icon" className="rounded-full">
        <Link href={href(to)} prefetch={false} aria-label={name}>
          {icon}
        </Link>
      </Button>
    ) : (
      <Button variant="outline" size="icon" className="rounded-full" disabled aria-label={name}>
        {icon}
      </Button>
    );
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground">
        {total} {total === 1 ? "result" : "results"}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          {step(page - 1, "Previous page", page > 1, <ChevronLeft aria-hidden="true" />)}
          <span>
            Page {page} of {pages}
          </span>
          {step(page + 1, "Next page", page < pages, <ChevronRight aria-hidden="true" />)}
        </div>
      )}
    </nav>
  );
}
