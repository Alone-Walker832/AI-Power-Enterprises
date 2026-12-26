import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { closeOwnTicket } from "@/app/dashboard/actions";
import { ActionButton } from "@/components/dashboard/action-button";
import { Notice } from "@/components/dashboard/notice";
import { ReplyForm } from "@/components/dashboard/support-forms";
import { BackLink, PageTitle, PriorityPill, TicketStatusPill } from "@/components/dashboard/ui";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { company } from "@/data/companyData";
import { formatDateTime } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { getTicket } from "@/lib/dashboard/data.server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Support ticket | AI Power Enterprises" };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { number } = await params;
  const { supabase, user } = await requireUser("/dashboard/support");
  const found = await getTicket(supabase, user.id, number);
  if (!found) notFound();
  const { ticket, replies } = found;
  const closed = ticket.status === "closed";

  const message = (id: string, author: string, body: string, at: string, mine: boolean) => (
    <li
      key={id}
      className={cn("surface-card p-4 sm:p-5", !mine && "border-primary/40 bg-primary/5")}
    >
      <p className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <span className="text-sm font-bold text-foreground">{author}</span>
        {formatDateTime(at)}
      </p>
      <p className="mt-2 text-sm break-words whitespace-pre-line">{body}</p>
    </li>
  );

  return (
    <div className="space-y-5">
      {!closed && <LiveRefresh />}
      {(await searchParams).created === "1" && (
        <Notice message={`Ticket ${ticket.ticket_number} opened.`} />
      )}
      <BackLink href="/dashboard/support">Support</BackLink>
      <PageTitle title={ticket.subject} intro={ticket.ticket_number}>
        <div className="flex flex-wrap gap-2">
          <PriorityPill priority={ticket.priority} />
          <TicketStatusPill status={ticket.status} />
        </div>
      </PageTitle>
      {(ticket.orders || ticket.licenses) && (
        <p className="text-sm">
          About{" "}
          {ticket.orders && (
            <Link
              href={`/dashboard/orders/${ticket.orders.order_number}`}
              className="font-semibold text-primary underline"
            >
              order {ticket.orders.order_number}
            </Link>
          )}
          {ticket.orders && ticket.licenses && " and "}
          {ticket.licenses && (
            <Link href="/dashboard/licenses" className="font-semibold text-primary underline">
              {ticket.licenses.product_name}
            </Link>
          )}
        </p>
      )}

      <ol className="space-y-3" aria-label="Conversation">
        {message("first", "You", ticket.description, ticket.created_at, true)}
        {replies.map((reply) => {
          const mine = reply.author_id === user.id;
          return message(reply.id, mine ? "You" : company.name, reply.body, reply.created_at, mine);
        })}
      </ol>

      {closed ? (
        <p className="rounded-2xl border border-border bg-muted/50 p-4 text-sm">
          This ticket is closed.{" "}
          <Link href="/dashboard/support/new" className="font-semibold text-primary underline">
            Open a new ticket
          </Link>{" "}
          if you need more help.
        </p>
      ) : (
        <section className="surface-card space-y-4 p-4 sm:p-5">
          <ReplyForm ticketNumber={ticket.ticket_number} />
          <ActionButton
            variant="ghost"
            size="sm"
            confirm="Close this ticket?"
            action={closeOwnTicket.bind(null, ticket.ticket_number)}
          >
            My problem is solved: close ticket
          </ActionButton>
        </section>
      )}
    </div>
  );
}
