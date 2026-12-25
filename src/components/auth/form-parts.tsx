"use client";

import { CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle, type LucideIcon } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_MIN, passwordStrength, STRENGTH_LABELS } from "@/lib/auth/password";
import { cn } from "@/lib/utils";

type FieldProps = ComponentProps<typeof Input> & {
  label: string;
  error?: string | undefined;
  hint?: ReactNode;
  /** Decorative picture at the start of the box. */
  icon?: LucideIcon;
};

function Leading({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <Icon
      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden="true"
    />
  );
}

const INPUT = "h-12 rounded-xl bg-background px-3.5";

export function Field({ label, error, hint, className, icon, ...props }: FieldProps) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {icon && <Leading icon={icon} />}
        <Input
          id={id}
          className={cn(INPUT, icon && "pl-10", error && "border-destructive", className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          {...props}
        />
      </div>
      {(error || hint) && (
        <p
          id={`${id}-note`}
          className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/** Password input with a show/hide button, and a strength meter for new passwords. */
export function PasswordField({
  label,
  error,
  meter = false,
  icon,
  ...props
}: FieldProps & { meter?: boolean }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const score = passwordStrength(value);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {icon && <Leading icon={icon} />}
        <Input
          id={id}
          type={visible ? "text" : "password"}
          className={cn(INPUT, "pr-12", icon && "pl-10", error && "border-destructive")}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || meter ? `${id}-note` : undefined}
          onInput={(event) => setValue(event.currentTarget.value)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((shown) => !shown)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
      <div id={`${id}-note`}>
        {meter && (
          <div className="space-y-1.5">
            <div className="flex gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={cn(
                    "h-1.5 flex-1 rounded-full bg-muted transition-colors duration-300",
                    value &&
                      score >= bar &&
                      (score <= 1
                        ? "bg-destructive"
                        : score === 2
                          ? "bg-amber-500"
                          : "bg-emerald-500"),
                  )}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {value
                ? `Strength: ${STRENGTH_LABELS[score]}`
                : `At least ${PASSWORD_MIN} characters, with letters and numbers.`}
            </p>
          </div>
        )}
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}

/** Six-digit authenticator code. */
export function CodeField({ error }: { error?: string | undefined }) {
  return (
    <Field
      label="Authenticator code"
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={7}
      placeholder="123 456"
      required
      autoFocus
      error={error}
      className="text-center font-mono text-xl tracking-[0.4em] md:text-xl"
    />
  );
}

export function SubmitButton({
  children,
  className,
  ...props
}: ComponentProps<typeof Button> & { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "h-12 w-full rounded-xl text-sm font-semibold shadow-lg shadow-primary/30",
        className,
      )}
      {...props}
    >
      {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}

export function FormAlert({
  status,
  message,
}: {
  status: "idle" | "error" | "success";
  message?: string | undefined;
}) {
  if (!message) return null;
  const failed = status === "error";
  const Icon = failed ? CircleAlert : CircleCheck;
  return (
    <p
      role={failed ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border p-3 text-sm",
        failed
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-emerald-500/40 bg-emerald-500/10 text-foreground",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
