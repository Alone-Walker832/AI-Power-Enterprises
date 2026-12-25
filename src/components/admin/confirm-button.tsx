"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { LoaderCircle } from "lucide-react";
import { useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/admin/result";

/** A button that asks before it runs a server action. */
export function ConfirmButton({
  action,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  children,
  ...button
}: {
  action: () => Promise<ActionResult | void>;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  children: ReactNode;
} & Omit<ComponentProps<typeof Button>, "onClick" | "type">) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      // A redirect from the action arrives here as navigation, with no result.
      const result = await action();
      if (result?.status === "error") toast.error(result.message);
      if (result?.status === "success") toast.success(result.message);
      setOpen(false);
    });

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <Dialog.Trigger asChild>
        <Button type="button" {...button}>
          {children}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          <Dialog.Title className="font-display text-lg font-bold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-muted-foreground">
            {description}
          </Dialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button type="button" variant="outline" className="rounded-xl" disabled={pending}>
                Cancel
              </Button>
            </Dialog.Close>
            <Button
              type="button"
              variant={destructive ? "destructive" : "default"}
              className="rounded-xl"
              disabled={pending}
              onClick={confirm}
            >
              {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
