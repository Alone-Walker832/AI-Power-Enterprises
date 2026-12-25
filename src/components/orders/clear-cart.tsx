"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { clearCart } from "@/lib/orders/actions";

export function ClearCart() {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  if (!asking) {
    return (
      <Button type="button" variant="ghost" className="h-11" onClick={() => setAsking(true)}>
        Clear cart
      </Button>
    );
  }
  return (
    <div role="group" aria-label="Confirm clearing the cart" className="flex items-center gap-2">
      <Button
        type="button"
        variant="destructive"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              const result = await clearCart();
              if (result.status === "success") toast.success(result.message);
              else toast.error(result.message);
            } catch {
              toast.error("No connection. Please try again.");
            }
            setAsking(false);
          })
        }
      >
        {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        Remove everything
      </Button>
      <Button type="button" variant="ghost" disabled={pending} onClick={() => setAsking(false)}>
        Keep
      </Button>
    </div>
  );
}
