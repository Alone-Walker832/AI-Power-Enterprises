import { Check, LifeBuoy, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink, InvoiceStatusPill, TicketStatusPill } from "@/components/dashboard/ui";
import { PriceNotice } from "@/components/marketing/price-notice";
import { CancelOrder } from "@/components/orders/cancel-order";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { OrderSheet } from "@/components/orders/order-sheet";
import { PrintActions } from "@/components/orders/print-actions";
import { StatusPill } from "@/components/orders/status-pill";
import { Button } from "@/components/ui/button";
import { formatAmount, formatDate, formatDateTime, label, licenseState } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listInvoices, listLicenses, listTickets } from "@/lib/dashboard/data.server";
import { getOrder } from "@/lib/orders/data.server";
import { documentTexts } from "@/lib/orders/document";
import { orderQuotation, orderSlip } from "@/lib/orders/documents.server";
import { CUSTOMER_CANCELLABLE, fitsPdfFont, STATUS_TEXT } from "@/lib/orders/shared";
import { getContact } from "@/lib/public-data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Order | AI Power Enterprises" };

type Props = {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ placed?: string; view?: string }>;
};

export default async function Page({ params, searchParams }: Props) {
  const { number } = await params;
  const { supabase, user } = await requireUser(`/dashboard/orders/${encodeURIComponent(number)}`);
  const found = await getOrder(supabase, user.id, number);
  if (!found) notFound();
  const { order, items, history } = found;
  const { placed, view } = await searchParams;
  const quotation = view === "quotation";
  const [sheet, contact, invoices, licenses, tickets] = await Promise.all([
    (quotation ? orderQuotation : orderSlip)(order, items),
    getContact(),
    listInvoices(supabase, user.id, order.id),
    listLicenses(supabase, user.id, order.id),
    listTickets(supabase, user.id, order.id),
  ]);
  const open = order.status !== "completed" && order.status !== "cancelled";
  const chat = `${contact.whatsappHref.split("?")[0]}?text=${encodeURIComponent(
    `Assalam o Alaikum, I am asking about my order ${order.order_number}.`,
  )}`;
  const base = `/dashboard/orders/${order.order_number}`;
  const related = invoices.length + licenses.length + tickets.length > 0;
  const row =
    "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 p-3 text-sm transition-colors hover:border-primary/50 hover:bg-primary/5";

  return (
    <div className="space-y-5">
      {open && <LiveRefresh />}
      <div className="space-y-5 print:hidden">
        <BackLink href="/dashboard/orders">My orders</BackLink>
        {placed === "1" && <PriceNotice kind="placed" />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold break-words">
              Order {order.order_number}
            </h1>
            <p className="text-sm text-muted-foreground">{STATUS_TEXT[order.status].note}</p>
            {order.agreed_amount !== null && (
              <p className="mt-1 text-sm font-semibold">
                Agreed amount: {formatAmount(order.agreed_amount, order.currency)}
              </p>
            )}
          </div>
          <StatusPill status={order.status} />
        </div>

        <nav aria-label="Document" className="inline-flex rounded-xl border border-border p-1">
          {[
            { href: base, text: "Order slip", active: !quotation },
            { href: `${base}?view=quotation`, text: "Quotation", active: quotation },
          ].map((tab) => (
            <Link
              key={tab.text}
              href={tab.href}
              scroll={false}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-semibold",
                tab.active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {tab.text}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-start gap-3">
          <PrintActions
            pdfHref={
              fitsPdfFont(documentTexts(sheet))
                ? `${base}/pdf${quotation ? "?view=quotation" : ""}`
                : null
            }
          />
          <Button asChild variant="outline" className="h-11">
            <Link href={`/dashboard/support/new?order=${order.order_number}`}>
              <LifeBuoy aria-hidden="true" /> Raise support ticket about this order
            </Link>
          </Button>
          <Button asChild variant="ghost" className="h-11">
            <a href={chat} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" /> Ask on WhatsApp
            </a>
          </Button>
          {CUSTOMER_CANCELLABLE.includes(order.status) && (
            <CancelOrder orderNumber={order.order_number} />
          )}
        </div>
      </div>

      <OrderSheet document={sheet} />

      {related && (
        <section className="surface-card p-5 print:hidden" aria-labelledby="related-title">
          <h2 id="related-title" className="font-display text-lg font-bold">
            With this order
          </h2>
          <ul className="mt-3 space-y-2">
            {invoices.map((invoice) => (
              <li key={invoice.id}>
                <Link href={`/dashboard/invoices/${invoice.invoice_number}`} className={row}>
                  <span className="font-semibold">Invoice {invoice.invoice_number}</span>
                  <InvoiceStatusPill status={invoice.status} />
                </Link>
              </li>
            ))}
            {licenses.map((license) => (
              <li key={license.id}>
                <Link href="/dashboard/licenses" className={row}>
                  <span className="font-semibold break-words">{license.product_name}</span>
                  <span className="text-muted-foreground">
                    {label(licenseState(license.status, license.expires_on))}
                    {license.expires_on && ` · until ${formatDate(license.expires_on)}`}
                  </span>
                </Link>
              </li>
            ))}
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link href={`/dashboard/support/${ticket.ticket_number}`} className={row}>
                  <span className="min-w-0 break-words">
                    <span className="font-semibold">{ticket.ticket_number}</span> {ticket.subject}
                  </span>
                  <TicketStatusPill status={ticket.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="surface-card p-5 print:hidden" aria-labelledby="history-title">
        <h2 id="history-title" className="font-display text-lg font-bold">
          Status history
        </h2>
        <ol className="mt-4 space-y-4">
          {history.map((entry, index) => (
            <li key={entry.id} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="size-3.5" aria-hidden="true" />
              </span>
              <span className="text-sm">
                <span className="block font-semibold">
                  {STATUS_TEXT[entry.to_status].label}
                  {index === history.length - 1 && (
                    <span className="ml-2 text-xs font-medium text-muted-foreground">Current</span>
                  )}
                </span>
                <span className="text-muted-foreground">{formatDateTime(entry.created_at)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
