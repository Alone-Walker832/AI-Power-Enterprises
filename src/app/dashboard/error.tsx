"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function AccountError({ reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    toast.error("This page could not be loaded.", { id: "account-error" });
  }, []);
  return (
    <div role="alert" className="surface-card flex flex-col items-center gap-3 p-8 text-center">
      <TriangleAlert className="size-8 text-destructive" aria-hidden="true" />
      <h1 className="font-display text-xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        We could not load this page. Nothing was lost. Please try again in a moment.
      </p>
      <Button type="button" className="h-11 rounded-xl" onClick={reset}>
        <RotateCcw aria-hidden="true" /> Try again
      </Button>
    </div>
  );
}
