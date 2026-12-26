import { NextResponse } from "next/server";
import { getUser, isBlocked } from "@/lib/auth/session";
import { getInvoice } from "@/lib/dashboard/data.server";
import { getOrder } from "@/lib/orders/data.server";
import { documentTexts } from "@/lib/orders/document";
import { invoiceDocument } from "@/lib/orders/documents.server";
import { pdfResponse, renderPdf } from "@/lib/orders/pdf.server";
import { fitsPdfFont } from "@/lib/orders/shared";
import { createSessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The signed-in customer's own issued invoice as a file. Anyone else gets "not found". */
export async function GET(request: Request, context: { params: Promise<{ number: string }> }) {
  const { number } = await context.params;
  const db = await createSessionClient();
  const user = await getUser();
  if (!db || !user || (await isBlocked())) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const invoice = await getInvoice(db, user.id, number);
  const found = invoice?.orders ? await getOrder(db, user.id, invoice.orders.order_number) : null;
  if (!invoice || !found) return new Response("Not found", { status: 404 });

  const sheet = await invoiceDocument(invoice, found.order, found.items);
  if (!fitsPdfFont(documentTexts(sheet))) {
    // Never a file with missing letters: the print view writes every script.
    return NextResponse.redirect(new URL(`/dashboard/invoices/${number}`, request.url));
  }
  return pdfResponse(await renderPdf(sheet), invoice.invoice_number);
}
