import { NextResponse } from "next/server";
import { getUser, isBlocked } from "@/lib/auth/session";
import { getOrder } from "@/lib/orders/data.server";
import { documentTexts } from "@/lib/orders/document";
import { orderQuotation, orderSlip } from "@/lib/orders/documents.server";
import { pdfResponse, renderPdf } from "@/lib/orders/pdf.server";
import { fitsPdfFont } from "@/lib/orders/shared";
import { createSessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The signed-in customer's own slip, or its quotation, as a file. Anyone else gets "not found". */
export async function GET(request: Request, context: { params: Promise<{ number: string }> }) {
  const { number } = await context.params;
  const db = await createSessionClient();
  const user = await getUser();
  if (!db || !user || (await isBlocked())) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const found = await getOrder(db, user.id, number);
  if (!found) return new Response("Not found", { status: 404 });

  const quotation = new URL(request.url).searchParams.get("view") === "quotation";
  const slip = await (quotation ? orderQuotation : orderSlip)(found.order, found.items);
  if (!fitsPdfFont(documentTexts(slip))) {
    // Never a file with missing letters: the print view writes every script.
    return NextResponse.redirect(new URL(`/dashboard/orders/${number}`, request.url));
  }
  const name = found.order.order_number;
  return pdfResponse(await renderPdf(slip), quotation ? `quotation-${name}` : name);
}
