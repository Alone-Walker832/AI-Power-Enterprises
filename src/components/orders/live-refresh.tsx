"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reads the order again when the tab is opened and every half minute while it is in view. */
export function LiveRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, seconds * 1000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, [router, seconds]);
  return null;
}
