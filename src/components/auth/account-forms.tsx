"use client";

import { Lock, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  confirmEmailLink,
  forgotPassword,
  login,
  resendConfirmation,
  resetPassword,
  signup,
} from "@/app/(auth)/actions";
import { IDLE, type FormState } from "@/lib/auth/form-state";
import { CodeField, Field, FormAlert, PasswordField, SubmitButton } from "./form-parts";

const LINK = "font-semibold text-primary hover:underline";

/** A failed attempt is announced as well as written next to the button. */
function useErrorToast(state: FormState) {
  useEffect(() => {
    if (state.status === "error" && state.message) toast.error(state.message);
  }, [state]);
}

function GoogleButton({ next }: { next: string }) {
  return (
    <>
      <a
        href={`/auth/google?next=${encodeURIComponent(next)}`}
        className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-input bg-background text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
          />
          <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
          <path
            fill="#EA4335"
            d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"
          />
        </svg>
        Continue with Google
      </a>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

export function LoginForm({
  next,
  google,
  notice,
}: {
  next: string;
  google: boolean;
  notice?: string | undefined;
}) {
  const [state, action] = useActionState(login, IDLE);
  const [resent, resend] = useActionState(resendConfirmation, IDLE);
  useErrorToast(state);

  return (
    <div className="space-y-4">
      {google && <GoogleButton next={next} />}
      <FormAlert status="error" message={state.status === "idle" ? notice : undefined} />
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <Field
          label="Email"
          icon={Mail}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.["email"]}
          error={state.errors?.["email"]}
        />
        <PasswordField
          label="Password"
          icon={Lock}
          name="password"
          autoComplete="current-password"
          required
          error={state.errors?.["password"]}
        />
        <div className="text-right text-sm">
          <Link href="/forgot-password" className={LINK}>
            Forgot password?
          </Link>
        </div>
        <FormAlert status={state.status} message={state.message} />
        <SubmitButton>Sign in</SubmitButton>
      </form>
      {state.values?.["unconfirmed"] && (
        <form action={resend} className="space-y-3">
          <input type="hidden" name="email" value={state.values["email"] ?? ""} />
          <FormAlert status={resent.status} message={resent.message} />
          <SubmitButton variant="outline">Send the confirmation link again</SubmitButton>
        </form>
      )}
    </div>
  );
}

export function SignupForm({ google, next }: { google: boolean; next: string }) {
  const [state, action] = useActionState(signup, IDLE);
  useErrorToast(state);
  if (state.status === "success") return <FormAlert status="success" message={state.message} />;

  return (
    <div className="space-y-4">
      {google && <GoogleButton next={next} />}
      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <Field
          label="Full name"
          icon={UserRound}
          name="fullName"
          autoComplete="name"
          required
          maxLength={120}
          defaultValue={state.values?.["fullName"]}
          error={state.errors?.["fullName"]}
        />
        <Field
          label="Email"
          icon={Mail}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.["email"]}
          error={state.errors?.["email"]}
        />
        <PasswordField
          label="Password"
          icon={Lock}
          name="password"
          autoComplete="new-password"
          required
          meter
          error={state.errors?.["password"]}
        />
        <FormAlert status={state.status} message={state.message} />
        <SubmitButton>Create account</SubmitButton>
      </form>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, IDLE);
  if (state.status === "success") return <FormAlert status="success" message={state.message} />;

  return (
    <form action={action} className="space-y-4" noValidate>
      <Field
        label="Email"
        icon={Mail}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.["email"]}
        error={state.errors?.["email"]}
      />
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton>Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ needsCode }: { needsCode: boolean }) {
  const [state, action] = useActionState(resetPassword, IDLE);
  return (
    <form action={action} className="space-y-4" noValidate>
      <PasswordField
        label="New password"
        icon={Lock}
        name="password"
        autoComplete="new-password"
        required
        meter
        error={state.errors?.["password"]}
      />
      {needsCode && <CodeField error={state.errors?.["code"]} />}
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton>Save new password</SubmitButton>
    </form>
  );
}

export function ConfirmLinkForm({
  type,
  tokenHash,
  next,
}: {
  type: string;
  tokenHash: string;
  next: string;
}) {
  const [state, action] = useActionState(confirmEmailLink, IDLE);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="next" value={next} />
      <FormAlert status={state.status} message={state.message} />
      <SubmitButton>Continue</SubmitButton>
    </form>
  );
}
