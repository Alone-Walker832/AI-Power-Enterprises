import { ArrowRight, LifeBuoy, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { PageTitle, PriorityPill, TicketStatusPill } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listTickets } from "@/lib/dashboard/data.server";

export const metadata: Metadata = { title: "Support | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/support");
  const tickets = await listTickets(supabase, user.id);

  return (
    <div className="space-y-5">
      <PageTitle title="Support" intro="Your tickets with our team.">
        <Button asChild className="h-11 rounded-xl shadow-lg shadow-primary/25">
          <Link href="/dashboard/support/new">
            <Plus aria-hidden="true" /> New ticket
          </Link>
        </Button>
      </PageTitle>
      {tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No tickets yet">
          Open a ticket when you need help with an order, a server or a service.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link
                href={`/dashboard/support/${ticket.ticket_number}`}
                className="surface-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <span className="min-w-0">
                  <span className="block font-semibold break-words">{ticket.subject}</span>
                  <span className="text-xs text-muted-foreground">
                    {ticket.ticket_number} · Updated {formatDateTime(ticket.updated_at)}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <PriorityPill priority={ticket.priority} />
                  <TicketStatusPill status={ticket.status} />
                  <ArrowRight className="size-4 text-primary" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
