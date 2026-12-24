import Link from "next/link";
import { Server } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ServerNotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <Server className="size-12 text-muted-foreground/40" aria-hidden="true" />
      <h1 className="font-display text-xl font-bold">Server Not Found</h1>
      <p className="text-sm text-muted-foreground">
        The server model you&apos;re looking for is not in our catalog.
      </p>
      <Button asChild variant="outline">
        <Link href="/servers">← Back to Server Catalog</Link>
      </Button>
    </div>
  );
}
