import type { ReactNode } from "react";

/** Heading, form card and the line under it, used by every sign-in and recovery screen. */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="w-full max-w-[26rem] animate-in duration-500 fill-mode-both fade-in slide-in-from-bottom-3">
      <div className="mb-5 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm text-balance break-words text-muted-foreground">{subtitle}</p>
      </div>
      <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xl shadow-primary/10 sm:p-7">
        {children}
      </div>
      {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}
