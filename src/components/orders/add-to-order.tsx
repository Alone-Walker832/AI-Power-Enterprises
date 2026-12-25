"use client";

import { LoaderCircle, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addItemToCart } from "@/lib/shop/actions";
import { cn } from "@/lib/utils";

/** Adds one server or service to the cart. A visitor signs in first and comes back here. */
export function AddToOrder({
  kind,
  id,
  path,
  className,
}: {
  kind: "server" | "service";
  id: string;
  path: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      try {
        const result = await addItemToCart(kind, id);
        if (result.status === "signin") {
          toast.info("Sign in to continue. We will bring you back here.");
          router.push(`/login?next=${encodeURIComponent(path)}`);
        } else if (result.status === "error") {
          toast.error(result.message);
        } else {
          toast.success(result.message, {
            action: { label: "View", onClick: () => router.push("/dashboard/cart") },
          });
        }
      } catch {
        toast.error("No connection. Please try again.");
      }
    });

  return (
    <Button
      type="button"
      variant="outline"
      className={cn("h-12", className)}
      disabled={pending}
      onClick={add}
    >
      {pending ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <ShoppingCart aria-hidden="true" />
      )}
      Add to order
    </Button>
  );
}
