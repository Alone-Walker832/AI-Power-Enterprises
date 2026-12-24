import type { ReactNode } from "react";

/** Short entrance transition on every navigation. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-[400ms] fill-mode-both">
      {children}
    </div>
  );
}
