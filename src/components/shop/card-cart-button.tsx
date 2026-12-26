"use client";

import { LoaderCircle, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { signInHref } from "@/lib/public-map";
import { addToCart } from "@/lib/shop/actions";

/** One of this product into the cart, straight from its card. */
export function CardCartButton({ productId, path }: { productId: string; path: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const add = () =>
    start(async () => {
      try {
        const result = await addToCart(productId, 1);
        if (result.status === "signin") {
          toast.info("Sign in to continue. We will bring you back to this item.");
          router.push(signInHref(path, { action: "cart", quantity: 1 }));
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
    <Button type="button" className="h-11 w-full rounded-xl" disabled={pending} onClick={add}>
      {pending ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <ShoppingCart aria-hidden="true" />
      )}
      Add to Cart
    </Button>
  );
}
