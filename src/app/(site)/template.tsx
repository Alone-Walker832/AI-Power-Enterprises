import type { ReactNode } from "react";
import { RevealObserver } from "@/components/layout/reveal-observer";

/** Short entrance transition on every navigation. It moves but never fades: text that starts
 * invisible counts as painted seconds late (LCP). */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <div className="animate-in slide-in-from-bottom-2 duration-[400ms] fill-mode-both">
      {children}
      <RevealObserver />
    </div>
  );
}
