import { NextResponse } from "next/server";
import { getUser, isBlocked } from "@/lib/auth/session";
import { today } from "@/lib/admin/format";
import { documentTexts } from "@/lib/orders/document";
import { quotation } from "@/lib/orders/documents.server";
import { pdfResponse, renderPdf } from "@/lib/orders/pdf.server";
import { fitsPdfFont } from "@/lib/orders/shared";
import { createSessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const db = await createSessionClient();
  const user = await getUser();
  if (!db || !user || (await isBlocked())) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const document = await quotation(db, user);
  if (!document || !fitsPdfFont(documentTexts(document))) {
    return NextResponse.redirect(new URL("/dashboard/quotation", request.url));
  }
  return pdfResponse(await renderPdf(document), `quotation-${today()}`);
}
