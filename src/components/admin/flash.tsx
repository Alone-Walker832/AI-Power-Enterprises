"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { NOTICES, type NoticeCode } from "@/lib/admin/result";

/** The message that follows a redirect, shown once and then removed from the address. */
export function Flash({ notice }: { notice: string | undefined }) {
  useEffect(() => {
    if (!notice || !Object.hasOwn(NOTICES, notice)) return;
    // The id stops a second copy when React runs effects twice in development.
    toast.success(NOTICES[notice as NoticeCode], { id: `notice-${notice}` });
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url);
  }, [notice]);
  return null;
}
