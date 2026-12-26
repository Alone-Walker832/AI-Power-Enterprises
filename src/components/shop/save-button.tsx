"use client";

import { Heart, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition, type ComponentProps } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveItemToWishlist } from "@/lib/shop/actions";

/** Saves a server or service for later. A visitor signs in first and comes back here. */
export function SaveButton({
  kind,
  id,
  path,
  ...button
}: {
  kind: "server" | "service";
  id: string;
  path: string;
} & Omit<ComponentProps<typeof Button>, "onClick" | "type" | "asChild" | "children" | "id">) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      try {
        const result = await saveItemToWishlist(kind, id);
        if (result.status === "signin") {
          toast.info("Sign in to continue. We will bring you back here.");
          router.push(`/login?next=${encodeURIComponent(path)}`);
        } else if (result.status === "error") {
          toast.error(result.message);
        } else {
          toast.success(result.message, {
            action: { label: "View", onClick: () => router.push("/dashboard/wishlist") },
          });
        }
      } catch {
        toast.error("No connection. Please try again.");
      }
    });

  return (
    <Button type="button" variant="outline" {...button} disabled={pending} onClick={save}>
      {pending ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <Heart aria-hidden="true" />
      )}
      Save to wishlist
    </Button>
  );
}
