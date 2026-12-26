"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import type { AccountResult } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";

/** Runs one account action and says how it went. With "confirm" it asks once more first. */
export function ActionButton({
  action,
  confirm,
  children,
  ...button
}: {
  action: () => Promise<AccountResult>;
  confirm?: string;
  children: ReactNode;
} & Omit<ComponentProps<typeof Button>, "onClick" | "type" | "asChild">) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      try {
        const result = await action();
        if (result.status === "success") toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("No connection. Please try again.");
      }
      setAsking(false);
    });

  if (asking) {
    return (
      <span
        role="group"
        aria-label="Please confirm"
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/5 p-2"
      >
        <span className="text-sm font-medium">{confirm}</span>
        <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={run}>
          {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Yes
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => setAsking(false)}
          autoFocus
        >
          No
        </Button>
      </span>
    );
  }
  return (
    <Button
      type="button"
      {...button}
      disabled={pending || button.disabled}
      onClick={confirm ? () => setAsking(true) : run}
    >
      {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}
