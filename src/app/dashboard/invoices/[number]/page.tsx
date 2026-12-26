import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink, InvoiceStatusPill, PageTitle } from "@/components/dashboard/ui";
import { OrderSheet } from "@/components/orders/order-sheet";
import { PrintActions } from "@/components/orders/print-actions";
import { requireUser } from "@/lib/auth/session";
import { getInvoice } from "@/lib/dashboard/data.server";
import { getOrder } from "@/lib/orders/data.server";
import { documentTexts } from "@/lib/orders/document";
import { invoiceDocument } from "@/lib/orders/documents.server";
import { fitsPdfFont } from "@/lib/orders/shared";

export const metadata: Metadata = { title: "Invoice | AI Power Enterprises" };

export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const { supabase, user } = await requireUser("/dashboard/invoices");
  const invoice = await getInvoice(supabase, user.id, number);
  if (!invoice?.orders) notFound();
  const found = await getOrder(supabase, user.id, invoice.orders.order_number);
  if (!found) notFound();
  const sheet = await invoiceDocument(invoice, found.order, found.items);

  return (
    <div className="space-y-5">
      <div className="space-y-4 print:hidden">
        <BackLink href="/dashboard/invoices">Invoices</BackLink>
        <PageTitle title={`Invoice ${invoice.invoice_number}`}>
          <InvoiceStatusPill status={invoice.status} />
        </PageTitle>
        <PrintActions
          pdfHref={
            fitsPdfFont(documentTexts(sheet))
              ? `/dashboard/invoices/${invoice.invoice_number}/pdf`
              : null
          }
        />
      </div>
      <OrderSheet document={sheet} />
    </div>
  );
}
