"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Shows a one-time message after a redirect, then removes it from the address bar. */
export function Notice({ message }: { message: string }) {
  useEffect(() => {
    toast.success(message, { id: "notice" });
    window.history.replaceState(null, "", window.location.pathname);
  }, [message]);
  return null;
}
