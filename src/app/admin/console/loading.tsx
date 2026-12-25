import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return (
    <div role="status" className="flex min-h-64 items-center justify-center gap-3">
      <LoaderCircle className="size-6 animate-spin text-primary" aria-hidden="true" />
      <span className="text-sm text-muted-foreground">Loading…</span>
    </div>
  );
}
