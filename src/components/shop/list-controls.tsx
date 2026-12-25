"use client";

import { LoaderCircle, ShoppingCart, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  moveToCart,
  removeCartLine,
  removeWish,
  setCartQuantity,
  type ShopResult,
} from "@/lib/shop/actions";

function useShopAction() {
  const [pending, start] = useTransition();
  const run = (work: () => Promise<ShopResult>) =>
    start(async () => {
      try {
        const result = await work();
        if (result.status === "success") toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("No connection. Please try again.");
      }
    });
  return { pending, run };
}

export function CartLineControls({
  id,
  name,
  quantity,
}: {
  id: string;
  name: string;
  quantity: number;
}) {
  const { pending, run } = useShopAction();
  return (
    <form
      // Shows the saved number again after every change.
      key={quantity}
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = Number(new FormData(event.currentTarget).get("quantity"));
        run(() => setCartQuantity(id, value));
      }}
    >
      <input
        type="number"
        name="quantity"
        min={1}
        max={1000}
        defaultValue={quantity}
        aria-label={`Quantity of ${name}`}
        className="h-11 w-20 rounded-xl border border-input bg-background px-3 text-sm"
      />
      <Button type="submit" variant="outline" className="h-11 rounded-xl" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        Update
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 rounded-xl"
        disabled={pending}
        aria-label={`Remove ${name} from your cart`}
        onClick={() => run(() => removeCartLine(id))}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </form>
  );
}

export function WishControls({
  id,
  name,
  available,
}: {
  id: string;
  name: string;
  available: boolean;
}) {
  const { pending, run } = useShopAction();
  return (
    <div className="flex items-center gap-2">
      {available && (
        <Button
          className="h-11 rounded-xl"
          disabled={pending}
          onClick={() => run(() => moveToCart(id))}
        >
          <ShoppingCart aria-hidden="true" /> Move to cart
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="size-11 rounded-xl"
        disabled={pending}
        aria-label={`Remove ${name} from your wishlist`}
        onClick={() => run(() => removeWish(id))}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}
