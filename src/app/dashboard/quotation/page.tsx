import { ArrowLeft, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { OrderSheet } from "@/components/orders/order-sheet";
import { PrintActions } from "@/components/orders/print-actions";
import { requireUser } from "@/lib/auth/session";
import { documentTexts } from "@/lib/orders/document";
import { quotation } from "@/lib/orders/documents.server";
import { fitsPdfFont } from "@/lib/orders/shared";

export const metadata: Metadata = { title: "Quotation | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/quotation");
  const document = await quotation(supabase, user);

  return (
    <div className="space-y-5">
      <div className="space-y-4 print:hidden">
        <Link
          href="/dashboard/cart"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Cart
        </Link>
        <h1 className="font-display text-2xl font-bold">Quotation</h1>
        {document && (
          <PrintActions
            pdfHref={fitsPdfFont(documentTexts(document)) ? "/dashboard/quotation/pdf" : null}
          />
        )}
      </div>
      {document ? (
        <OrderSheet document={document} />
      ) : (
        <EmptyState icon={FileText} title="Nothing to quote yet">
          Add items to your cart first.{" "}
          <Link href="/products" className="font-semibold text-primary underline">
            Browse products
          </Link>
        </EmptyState>
      )}
    </div>
  );
}
