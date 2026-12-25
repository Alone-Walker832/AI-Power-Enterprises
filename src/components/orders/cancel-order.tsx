"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cancelOrder } from "@/lib/orders/actions";

/** Asks once more before cancelling: it cannot be undone. */
export function CancelOrder({ orderNumber }: { orderNumber: string }) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  const confirm = () =>
    start(async () => {
      try {
        const result = await cancelOrder(orderNumber);
        if (result.status === "success") toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("No connection. Please try again.");
      }
      setAsking(false);
    });

  if (!asking) {
    return (
      <Button type="button" variant="outline" className="h-11" onClick={() => setAsking(true)}>
        Cancel order
      </Button>
    );
  }
  return (
    <div
      role="group"
      aria-label="Confirm cancellation"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-3"
    >
      <p className="text-sm font-medium">Cancel this order? This cannot be undone.</p>
      <Button type="button" variant="destructive" disabled={pending} onClick={confirm}>
        {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        Yes, cancel it
      </Button>
      <Button
        type="button"
        variant="ghost"
        disabled={pending}
        onClick={() => setAsking(false)}
        autoFocus
      >
        Keep order
      </Button>
    </div>
  );
}
