"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex min-h-64 flex-col items-center justify-center gap-3 text-center"
    >
      <TriangleAlert className="size-8 text-destructive" aria-hidden="true" />
      <h1 className="font-display text-xl font-bold">This page could not be loaded</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Please try again. If the database was recently updated, run supabase/master.sql in the
        Supabase SQL Editor first.
        {error.digest && <span className="mt-1 block">Reference: {error.digest}</span>}
      </p>
      <Button type="button" className="rounded-xl" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
