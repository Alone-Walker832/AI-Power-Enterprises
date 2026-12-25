import { ArrowRight, FileText, ShoppingCart, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { PriceNotice } from "@/components/marketing/price-notice";
import { ClearCart } from "@/components/orders/clear-cart";
import { CartLineControls } from "@/components/shop/list-controls";
import { Button } from "@/components/ui/button";
import { label } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { getCartLines, lineProblem } from "@/lib/orders/data.server";
import { PRICE_TO_BE_DISCUSSED } from "@/lib/orders/shared";
import { getContact } from "@/lib/public-data";

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/cart");
  const [lines, contact] = await Promise.all([getCartLines(supabase, user.id), getContact()]);
  const quantity = lines.reduce((total, line) => total + line.quantity, 0);
  const blocked = lines.some((line) => lineProblem(line) !== null);
  const message = [
    "Please send me a quotation for:",
    ...lines.filter((line) => line.href).map((line) => `- ${line.quantity} x ${line.name}`),
  ].join("\n");
  const chat = `${contact.whatsappHref.split("?")[0]}?text=${encodeURIComponent(message)}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold">Your cart</h1>
        {lines.length > 0 && <ClearCart />}
      </div>
      {lines.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty">
          <Link href="/products" className="font-semibold text-primary underline">
            Browse products
          </Link>{" "}
          or see your{" "}
          <Link href="/dashboard/orders" className="font-semibold text-primary underline">
            orders
          </Link>
          .
        </EmptyState>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_20rem]">
          <ul className="surface-card divide-y divide-border/60">
            {lines.map((line) => {
              const problem = lineProblem(line);
              return (
                <li key={line.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    {line.href ? (
                      <Link href={line.href} className="font-semibold hover:text-primary">
                        {line.name}
                      </Link>
                    ) : (
                      <span className="font-semibold text-muted-foreground">{line.name}</span>
                    )}
                    <p className="text-xs text-muted-foreground">{label(line.kind)}</p>
                    {problem && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                        <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
                        {problem}
                      </p>
                    )}
                  </div>
                  <CartLineControls id={line.id} name={line.name} quantity={line.quantity} />
                </li>
              );
            })}
          </ul>

          <aside aria-label="Summary" className="surface-card space-y-4 p-5 xl:sticky xl:top-24">
            <h2 className="font-display text-lg font-bold">Summary</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Items</dt>
                <dd className="font-semibold">{lines.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Total quantity</dt>
                <dd className="font-semibold">{quantity}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border/60 pt-2">
                <dt className="text-muted-foreground">Price</dt>
                <dd className="font-display font-bold">{PRICE_TO_BE_DISCUSSED}</dd>
              </div>
            </dl>
            <PriceNotice kind="order" />
            <div className="space-y-2">
              {blocked ? (
                <>
                  <Button className="h-12 w-full" disabled>
                    Proceed to Checkout
                  </Button>
                  <p className="text-xs text-destructive">Fix the marked items first.</p>
                </>
              ) : (
                <Button asChild className="h-12 w-full">
                  <Link href="/dashboard/checkout">
                    Proceed to Checkout <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" className="h-11 w-full">
                <Link href="/dashboard/quotation">
                  <FileText aria-hidden="true" /> Download Quotation
                </Link>
              </Button>
              <Button asChild variant="ghost" className="h-11 w-full">
                <a href={chat} target="_blank" rel="noopener noreferrer">
                  Send list on WhatsApp
                </a>
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
