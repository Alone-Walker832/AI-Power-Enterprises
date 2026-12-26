import { KeyRound, LifeBuoy, Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { LICENSE_TONES, PageTitle, Pill } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { formatDate, label, licenseState, today } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listLicenses } from "@/lib/dashboard/data.server";
import { expiryText } from "@/lib/dashboard/shared";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Active licenses | AI Power Enterprises" };

// What needs attention comes first.
const RANK = { expiring: 0, expired: 1, active: 2, revoked: 3 } as const;

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/licenses");
  const on = today();
  const licenses = (await listLicenses(supabase, user.id))
    .map((license) => ({
      ...license,
      state: licenseState(license.status, license.expires_on, on),
    }))
    .sort((a, b) => RANK[a.state] - RANK[b.state]);

  return (
    <div className="space-y-5">
      <PageTitle title="Licenses" intro="Your service agreements and licenses, with end dates." />
      {licenses.length === 0 ? (
        <EmptyState icon={KeyRound} title="No licenses yet">
          When our team records a license or service agreement for you, it appears here.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {licenses.map((license) => (
            <li
              key={license.id}
              className={cn(
                "surface-card flex min-w-0 flex-col gap-3 p-4 sm:p-5",
                license.state === "expiring" && "border-amber-500/70 bg-amber-500/5",
                license.state === "expired" && "border-destructive/50 bg-destructive/5",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display font-bold break-words">{license.product_name}</h2>
                  {license.vendor && (
                    <p className="text-sm text-muted-foreground">{license.vendor}</p>
                  )}
                </div>
                <Pill tone={LICENSE_TONES[license.state]}>{label(license.state)}</Pill>
              </div>
              <p className="font-display text-lg font-bold">
                {expiryText(license.state, license.expires_on, on)}
              </p>
              <dl className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2 text-sm">
                {[
                  ["Starts", license.starts_on && formatDate(license.starts_on)],
                  ["Expires", license.expires_on && formatDate(license.expires_on)],
                  ["Seats", license.seats],
                  ["Key ends in", license.key_hint],
                ]
                  .filter(([, value]) => value)
                  .map(([name, value]) => (
                    <div key={name as string} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{name}</dt>
                      <dd className="font-medium break-words">{value}</dd>
                    </div>
                  ))}
              </dl>
              <div className="flex flex-wrap gap-2">
                {license.orders && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/dashboard/orders/${license.orders.order_number}`}>
                      <Package aria-hidden="true" /> {license.orders.order_number}
                    </Link>
                  </Button>
                )}
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/dashboard/support/new?license=${license.id}`}>
                    <LifeBuoy aria-hidden="true" />
                    {license.state === "active" ? "Get support" : "Ask about renewal"}
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
