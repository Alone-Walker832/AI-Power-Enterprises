import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NotFoundContent({
  what,
  back,
}: {
  what: string;
  back: { href: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">That {what} is not available</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        It may have been removed, or the address is not right.
      </p>
      <Button asChild className="mt-6 h-11 rounded-xl px-6">
        <Link href={back.href}>{back.label}</Link>
      </Button>
    </div>
  );
}
