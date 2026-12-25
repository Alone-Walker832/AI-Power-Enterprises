import { ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PriceNotice } from "@/components/marketing/price-notice";
import { CheckoutForm } from "@/components/orders/checkout-form";
import { EmptyState } from "@/components/content/empty-state";
import { requireUser } from "@/lib/auth/session";
import { getCartLines, lineProblem } from "@/lib/orders/data.server";
import { PRICE_TO_BE_DISCUSSED } from "@/lib/orders/shared";

export const metadata: Metadata = { title: "Checkout | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/checkout");
  const [lines, profile, address] = await Promise.all([
    getCartLines(supabase, user.id),
    supabase.from("profiles").select("full_name, company, phone").eq("id", user.id).maybeSingle(),
    supabase
      .from("addresses")
      .select("line1, line2, city")
      .eq("user_id", user.id)
      .eq("is_default", true)
      .limit(1)
      .maybeSingle(),
  ]);
  // The cart explains what is wrong with a line.
  if (lines.some((line) => lineProblem(line) !== null)) redirect("/dashboard/cart");

  if (lines.length === 0) {
    return (
      <div className="space-y-5">
        <h1 className="font-display text-2xl font-bold">Checkout</h1>
        <EmptyState icon={ShoppingCart} title="Your cart is empty">
          Add something first, then come back.{" "}
          <Link href="/products" className="font-semibold text-primary underline">
            Browse products
          </Link>
        </EmptyState>
      </div>
    );
  }

  const initial = {
    name: profile.data?.full_name ?? "",
    company: profile.data?.company ?? "",
    phone: profile.data?.phone ?? "",
    email: user.email ?? "",
    address: [address.data?.line1, address.data?.line2].filter(Boolean).join(", "),
    city: address.data?.city ?? "",
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Checkout</h1>
      <PriceNotice kind="order" />
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="order-2 xl:order-1">
          <CheckoutForm initial={initial} />
        </div>
        <aside
          aria-label="Order summary"
          className="surface-card order-1 space-y-3 p-5 xl:sticky xl:top-24 xl:order-2"
        >
          <h2 className="font-display text-lg font-bold">Order summary</h2>
          <ul className="divide-y divide-border/60 text-sm">
            {lines.map((line) => (
              <li key={line.id} className="flex justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{line.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">× {line.quantity}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between gap-3 border-t border-border/60 pt-3 text-sm">
            <span className="text-muted-foreground">Price</span>
            <span className="font-display font-bold">{PRICE_TO_BE_DISCUSSED}</span>
          </p>
          <Link href="/dashboard/cart" className="text-sm font-semibold text-primary underline">
            Change the cart
          </Link>
        </aside>
      </div>
    </div>
  );
}
