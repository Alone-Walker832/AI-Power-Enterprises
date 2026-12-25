import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { CartLineControls } from "@/components/shop/list-controls";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getContact } from "@/lib/public-data";
import { lineItem, LINE_ITEMS } from "@/lib/shop/items";
import { PriceNotice } from "@/components/marketing/price-notice";

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/cart");
  const { data, error } = await supabase
    .from("cart_items")
    .select(`id, quantity, carts!inner(user_id), ${LINE_ITEMS}`)
    .eq("carts.user_id", user.id)
    .order("created_at");
  // The account error screen offers a retry.
  if (error) throw new Error("The cart could not be read.");

  const lines = (data ?? []).map((row) => ({
    id: row.id as string,
    quantity: row.quantity as number,
    ...lineItem(row),
  }));
  const contact = await getContact();
  const message = [
    "Please send me a quotation for:",
    ...lines.filter((line) => line.href).map((line) => `- ${line.quantity} x ${line.name}`),
  ].join("\n");
  const chat = `${contact.whatsappHref.split("?")[0]}?text=${encodeURIComponent(message)}`;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Your cart</h1>
      {lines.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty">
          <Link href="/products" className="font-semibold text-primary underline">
            Browse products
          </Link>
        </EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-border/60 rounded-3xl border border-border/70 bg-card">
            {lines.map((line) => (
              <li key={line.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                {line.href ? (
                  <Link href={line.href} className="min-w-0 font-semibold hover:text-primary">
                    {line.name}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">{line.name}</span>
                )}
                <CartLineControls id={line.id} name={line.name} quantity={line.quantity} />
              </li>
            ))}
          </ul>
          <div className="rounded-3xl border border-primary/30 bg-primary/5 p-6">
            <p className="font-display font-bold">Price to be discussed</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Send us your list and we will confirm availability and price with you.
            </p>
            <PriceNotice kind="order" className="mt-4" />
            <Button asChild className="mt-4 h-11 rounded-xl px-5">
              <a href={chat} target="_blank" rel="noopener noreferrer">
                Send list on WhatsApp
              </a>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
