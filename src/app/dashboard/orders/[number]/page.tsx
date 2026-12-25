import { ArrowLeft, Check, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PriceNotice } from "@/components/marketing/price-notice";
import { CancelOrder } from "@/components/orders/cancel-order";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { OrderSheet } from "@/components/orders/order-sheet";
import { PrintActions } from "@/components/orders/print-actions";
import { StatusPill } from "@/components/orders/status-pill";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { getOrder } from "@/lib/orders/data.server";
import { documentTexts } from "@/lib/orders/document";
import { orderSlip } from "@/lib/orders/documents.server";
import { CUSTOMER_CANCELLABLE, fitsPdfFont, STATUS_TEXT } from "@/lib/orders/shared";
import { getContact } from "@/lib/public-data";

export const metadata: Metadata = { title: "Order | AI Power Enterprises" };

type Props = {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ placed?: string }>;
};

export default async function Page({ params, searchParams }: Props) {
  const { number } = await params;
  const { supabase, user } = await requireUser(`/dashboard/orders/${encodeURIComponent(number)}`);
  const found = await getOrder(supabase, user.id, number);
  if (!found) notFound();
  const { order, items, history } = found;
  const [slip, contact] = await Promise.all([orderSlip(order, items), getContact()]);
  const placed = (await searchParams).placed === "1";
  const open = order.status !== "completed" && order.status !== "cancelled";
  const chat = `${contact.whatsappHref.split("?")[0]}?text=${encodeURIComponent(
    `Assalam o Alaikum, I am asking about my order ${order.order_number}.`,
  )}`;

  return (
    <div className="space-y-5">
      {open && <LiveRefresh />}
      <div className="space-y-5 print:hidden">
        <Link
          href="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> My orders
        </Link>
        {placed && <PriceNotice kind="placed" />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Order {order.order_number}</h1>
            <p className="text-sm text-muted-foreground">{STATUS_TEXT[order.status].note}</p>
          </div>
          <StatusPill status={order.status} />
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <PrintActions
            pdfHref={
              fitsPdfFont(documentTexts(slip))
                ? `/dashboard/orders/${order.order_number}/pdf`
                : null
            }
          />
          <Button asChild variant="ghost" className="h-11">
            <a href={chat} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" /> Ask about this order
            </a>
          </Button>
          {CUSTOMER_CANCELLABLE.includes(order.status) && (
            <CancelOrder orderNumber={order.order_number} />
          )}
        </div>
      </div>

      <OrderSheet document={slip} />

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
