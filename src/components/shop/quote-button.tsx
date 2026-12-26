import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { quoteHref } from "@/lib/public-map";

/** For an item that cannot be ordered online: opens the contact form with it already named. */
export function QuoteButton({
  name,
  path,
  ...button
}: { name: string; path: string } & Omit<ComponentProps<typeof Button>, "asChild" | "children">) {
  return (
    <Button asChild {...button}>
      <Link href={quoteHref(name, path)} prefetch={false}>
        <MessagesSquare aria-hidden="true" /> Request Quote / Discuss Price
      </Link>
    </Button>
  );
}
