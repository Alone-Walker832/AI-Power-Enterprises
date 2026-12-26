"use client";

import { CalendarCheck, LoaderCircle, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addItemToCart } from "@/lib/shop/actions";
import { cn } from "@/lib/utils";

const CTA = {
  server: { label: "Add to Cart / Order Now", icon: ShoppingCart },
  service: { label: "Book Service", icon: CalendarCheck },
} as const;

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
  const { label, icon: Icon } = CTA[kind];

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
      className={cn("h-12 shadow-lg shadow-primary/25", className)}
      disabled={pending}
      onClick={add}
    >
      {pending ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <Icon aria-hidden="true" />
      )}
      {label}
    </Button>
  );
}
