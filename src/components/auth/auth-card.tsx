import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** The centred card used by every sign-in and account-recovery screen. */
export function AuthCard({
  icon: Icon,
  title,
  subtitle,
  children,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both">
      <div className="rounded-3xl border border-border/70 bg-card/90 p-6 shadow-2xl shadow-primary/10 backdrop-blur-xl sm:p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/30">
            <Icon className="size-7" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-balance text-muted-foreground">{subtitle}</p>
        </div>
        {children}
      </div>
      {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}
