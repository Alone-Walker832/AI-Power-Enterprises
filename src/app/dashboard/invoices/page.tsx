import { ArrowRight, ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { InvoiceStatusPill, PageTitle } from "@/components/dashboard/ui";
import { formatAmount, formatDateTime } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listInvoices } from "@/lib/dashboard/data.server";
import { PAYMENT_LABELS } from "@/lib/orders/shared";

export const metadata: Metadata = { title: "Invoices | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/invoices");
  const invoices = await listInvoices(supabase, user.id);

  return (
    <div className="space-y-5">
      <PageTitle title="Invoices" intro="Open an invoice to print it or save it as a PDF." />
      {invoices.length === 0 ? (
        <EmptyState icon={ReceiptText} title="No invoices yet">
          An invoice appears here once our team has agreed a price with you and issued it.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {invoices.map((invoice) => (
            <li key={invoice.id}>
              <Link
                href={`/dashboard/invoices/${invoice.invoice_number}`}
                className="surface-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-sm font-bold">
                    {invoice.invoice_number}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {[
                      invoice.orders && `Order ${invoice.orders.order_number}`,
                      `Issued ${formatDateTime(invoice.issued_at)}`,
                      invoice.paid_at && `Paid ${formatDateTime(invoice.paid_at)}`,
                      invoice.payment_method &&
                        PAYMENT_LABELS[invoice.payment_method as keyof typeof PAYMENT_LABELS],
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-3">
                  <span className="font-display font-bold tabular-nums">
                    {formatAmount(invoice.amount, invoice.currency)}
                  </span>
                  <InvoiceStatusPill status={invoice.status} />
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
