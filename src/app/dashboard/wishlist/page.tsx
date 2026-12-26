import { Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { WishControls } from "@/components/shop/list-controls";
import { requireUser } from "@/lib/auth/session";
import { LINE_ITEMS, lineItem } from "@/lib/shop/items";

export const metadata: Metadata = { title: "Wishlist | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/wishlist");
  const { data, error } = await supabase
    .from("wishlist_items")
    .select(`id, ${LINE_ITEMS}`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error("The wishlist could not be read.");

  const lines = (data ?? []).map((row) => ({ id: row.id as string, ...lineItem(row) }));

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Your wishlist</h1>
      {lines.length === 0 ? (
        <EmptyState icon={Heart} title="Nothing saved yet">
          Save a product, server or service to find it again here.{" "}
          <Link href="/products" className="font-semibold text-primary underline">
            Browse products
          </Link>
        </EmptyState>
      ) : (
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
              <WishControls id={line.id} name={line.name} available={Boolean(line.href)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
