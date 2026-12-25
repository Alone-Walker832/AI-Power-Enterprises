"use client";

import { Heart, LoaderCircle, Minus, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { maxQuantity, parseIntent, signInHref, type Intent } from "@/lib/public-map";
import { addToCart, saveToWishlist, type ShopResult } from "@/lib/shop/actions";
import { cn } from "@/lib/utils";

/** Quantity, cart and wishlist. A visitor is sent to sign in and brought back to this item. */
export function ProductActions({
  productId,
  path,
  stock,
}: {
  productId: string;
  path: string;
  stock: number | null;
}) {
  const router = useRouter();
  const max = maxQuantity(stock);
  const [quantity, setQuantity] = useState(1);
  const [returning, setReturning] = useState<Intent["action"] | null>(null);
  const [pending, start] = useTransition();
  const soldOut = max === 0;

  // Back from signing in: restore the choice, and leave the last press to the customer.
  useEffect(() => {
    const intent = parseIntent(window.location.search);
    if (!intent) return;
    setQuantity(Math.min(intent.quantity, Math.max(max, 1)));
    setReturning(intent.action);
  }, [max]);

  const clamp = (value: number) => Math.min(Math.max(Math.trunc(value) || 1, 1), Math.max(max, 1));

  const run = (action: Intent["action"], work: () => Promise<ShopResult>) =>
    start(async () => {
      let result: ShopResult;
      try {
        result = await work();
      } catch {
        toast.error("No connection. Please try again.");
        return;
      }
      if (result.status === "signin") {
        toast.info("Sign in to continue. We will bring you back to this item.");
        router.push(signInHref(path, { action, quantity }));
        return;
      }
      setReturning(null);
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(result.message, {
        action: {
          label: "View",
          onClick: () => router.push(`/dashboard/${action}`),
        },
      });
    });

  return (
    <div className="space-y-3">
      {returning && (
        <p role="status" className="rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm">
          You are signed in. Press{" "}
          <strong>{returning === "cart" ? "Add to cart" : "Save to wishlist"}</strong> to finish.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-xl border border-input bg-card">
          <button
            type="button"
            onClick={() => setQuantity((value) => clamp(value - 1))}
            disabled={soldOut || quantity <= 1}
            className="flex h-full w-11 items-center justify-center rounded-l-xl hover:bg-muted disabled:opacity-40"
            aria-label="One fewer"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={Math.max(max, 1)}
            value={quantity}
            disabled={soldOut}
            onChange={(event) => setQuantity(clamp(Number(event.target.value)))}
            aria-label="Quantity"
            className="h-full w-14 bg-transparent text-center text-sm font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => setQuantity((value) => clamp(value + 1))}
            disabled={soldOut || quantity >= max}
            className="flex h-full w-11 items-center justify-center rounded-r-xl hover:bg-muted disabled:opacity-40"
            aria-label="One more"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        <Button
          type="button"
          onClick={() => run("cart", () => addToCart(productId, quantity))}
          disabled={pending || soldOut}
          className={cn(
            "h-12 flex-1 rounded-xl px-6 shadow-lg shadow-primary/25 sm:flex-none",
            returning === "cart" && "ring-4 ring-primary/40",
          )}
        >
          {pending ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <ShoppingCart aria-hidden="true" />
          )}
          {soldOut ? "Out of stock" : "Add to cart"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => run("wishlist", () => saveToWishlist(productId))}
          disabled={pending}
          className={cn(
            "h-12 rounded-xl bg-card px-5",
            returning === "wishlist" && "ring-4 ring-primary/40",
          )}
        >
          <Heart aria-hidden="true" /> Save to wishlist
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        We confirm the price with you before anything is ordered. You can also{" "}
        <Link href="/contact#request" className="font-semibold text-primary underline">
          ask for a quotation
        </Link>
        .
      </p>
    </div>
  );
}
