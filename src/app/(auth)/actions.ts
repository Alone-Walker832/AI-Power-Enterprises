"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_OPTIONS } from "@/lib/auth/config";
import { requestOrigin } from "@/lib/auth/origin";
import { RECOVERY_COOKIE } from "@/lib/auth/recovery-cookie";
import { nextFromEmail, safeNextPath } from "@/lib/auth/redirects";
import {
  emailSchema,
  fieldErrors,
  formText,
  loginSchema,
  resetSchema,
  signupSchema,
  totpSchema,
  type FormState,
} from "@/lib/auth/schemas";
import { verifiedTotp } from "@/lib/auth/admin";
import { requestIp, throttle, TOO_MANY, UNAVAILABLE } from "@/lib/auth/throttle";
import { createAuthClient, createSessionClient } from "@/lib/supabase/server";

const NEXT_COOKIE = "ape-next";

const NOT_CONFIGURED: FormState = {
  status: "error",
  message: "Accounts are not available yet. Please contact us by phone or WhatsApp.",
};

const RESET_SENT = "If an account exists for that email, a reset link is on its way.";

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const values = { email: formText(data, "email") };
  const parsed = loginSchema.safeParse({ ...values, password: formText(data, "password") });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createAuthClient();
  if (!supabase) return NOT_CONFIGURED;

  const ip = await requestIp();
  const { email, password } = parsed.data;
  const limited = await throttle([
    { scope: "login:ip", subject: ip, max: 30, windowSeconds: 900 },
    { scope: "login:ip-email", subject: `${ip} ${email}`, max: 8, windowSeconds: 900 },
    { scope: "login:email", subject: email, max: 40, windowSeconds: 900 },
  ]);
  if (limited) return { status: "error", message: limited, values };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        message: "Please confirm your email address first. Check your inbox for our link.",
        values: { ...values, unconfirmed: "yes" },
      };
    }
    const message =
      error.status === 429
        ? TOO_MANY
        : error.status && error.status < 500
          ? "Invalid email or password."
          : UNAVAILABLE;
    return { status: "error", message, values };
  }
  // The ban in Supabase Auth normally stops this earlier. This covers an account blocked only here.
  const signedIn = await createSessionClient();
  if ((await signedIn?.rpc("my_account_blocked"))?.data === true) {
    await signedIn?.auth.signOut({ scope: "local" });
    return { status: "error", message: "Invalid email or password.", values };
  }
  redirect(safeNextPath(formText(data, "next")));
}

export async function signup(_: FormState, data: FormData): Promise<FormState> {
  const values = { fullName: formText(data, "fullName"), email: formText(data, "email") };
  const parsed = signupSchema.safeParse({ ...values, password: formText(data, "password") });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createAuthClient();
  if (!supabase) return NOT_CONFIGURED;

  const { fullName, email, password } = parsed.data;
  const next = safeNextPath(formText(data, "next"));
  const limited = await throttle([
    { scope: "signup:ip", subject: await requestIp(), max: 5, windowSeconds: 3600 },
    { scope: "signup:email", subject: email, max: 3, windowSeconds: 3600 },
  ]);
  if (limited) return { status: "error", message: limited, values };

  const { data: result, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    console.error("[auth] sign-up failed:", error.code ?? error.status);
    const message =
      error.code === "weak_password"
        ? "That password is too easy to guess. Choose a longer or less common one."
        : error.code === "signup_disabled"
          ? "New accounts are closed at the moment. Please contact us."
          : error.status === 429
            ? TOO_MANY
            : "We could not create the account. Please try again later.";
    return { status: "error", message, values };
  }
  if (result.session) redirect(next);
  // Confirming the address in this browser brings the visitor back to what they wanted.
  (await cookies()).set(NEXT_COOKIE, next, { ...SESSION_COOKIE_OPTIONS, maxAge: 86400 });
  // Supabase answers the same way when the address is already registered, and so do we.
  return {
    status: "success",
    message: `Check ${email} for a link to confirm your address, then sign in.`,
  };
}

export async function resendConfirmation(_: FormState, data: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse({ email: formText(data, "email") });
  const supabase = await createAuthClient();
  if (!parsed.success || !supabase) return { status: "error", message: UNAVAILABLE };

  const { email } = parsed.data;
  const limited = await throttle([
    { scope: "resend:ip", subject: await requestIp(), max: 5, windowSeconds: 3600 },
    { scope: "resend:email", subject: email, max: 3, windowSeconds: 3600 },
  ]);
  if (limited) return { status: "error", message: limited };

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${await requestOrigin()}/auth/callback?next=/dashboard` },
  });
  if (error) console.error("[auth] resend failed:", error.code ?? error.status);
  return { status: "success", message: "If that address needs confirming, we have sent a link." };
}

export async function forgotPassword(_: FormState, data: FormData): Promise<FormState> {
  const values = { email: formText(data, "email") };
  const parsed = emailSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const supabase = await createAuthClient();
  if (!supabase) return NOT_CONFIGURED;

  const { email } = parsed.data;
  const limited = await throttle([
    { scope: "forgot:ip", subject: await requestIp(), max: 6, windowSeconds: 3600 },
    { scope: "forgot:email", subject: email, max: 3, windowSeconds: 3600 },
  ]);
  if (limited) return { status: "error", message: limited, values };

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await requestOrigin()}/auth/callback?next=/reset-password`,
  });
  // The same answer either way: the form must not reveal which addresses have accounts.
  if (error) console.error("[auth] reset email failed:", error.code ?? error.status);
  return { status: "success", message: RESET_SENT };
}

/** Sets the new password after an emailed link. Accounts with 2FA must also give a code. */
export async function resetPassword(_: FormState, data: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({ password: formText(data, "password") });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const supabase = await createSessionClient();
  const cookieStore = await cookies();
  const { data: current } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  if (!supabase || !current.user || !cookieStore.has(RECOVERY_COOKIE)) {
    return { status: "error", message: "This reset link has expired. Please request a new one." };
  }

  if ((await supabase.rpc("my_account_blocked")).data === true) {
    return { status: "error", message: "This account is suspended. Please contact us." };
  }

  const factor = verifiedTotp(current.user);
  const aal = (await supabase.auth.getClaims()).data?.claims.aal;
  if (factor && aal !== "aal2") {
    const code = totpSchema.safeParse(formText(data, "code"));
    if (!code.success) {
      return { status: "error", errors: { code: "Enter the 6-digit authenticator code." } };
    }
    const limited = await throttle([
      { scope: "totp", subject: current.user.id, max: 8, windowSeconds: 300 },
    ]);
    if (limited) return { status: "error", message: limited };
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code: code.data,
    });
    if (error) return { status: "error", errors: { code: "That code is not correct." } };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message =
      error.code === "same_password"
        ? "Choose a password you have not used here before."
        : error.code === "weak_password"
          ? "That password is too easy to guess."
          : "We could not change the password. Please request a new link.";
    return { status: "error", message };
  }
  // Whoever else was signed in with the old password is signed out.
  await supabase.auth.signOut({ scope: "others" });
  cookieStore.delete(RECOVERY_COOKIE);
  redirect("/dashboard?notice=password");
}

/** Completes an emailed link that carries a token (works in any browser). */
export async function confirmEmailLink(_: FormState, data: FormData): Promise<FormState> {
  const type = formText(data, "type") as EmailOtpType;
  const tokenHash = formText(data, "token_hash");
  const supabase = await createAuthClient();
  if (!supabase) return NOT_CONFIGURED;

  const limited = await throttle([
    { scope: "confirm:ip", subject: await requestIp(), max: 20, windowSeconds: 900 },
  ]);
  if (limited) return { status: "error", message: limited };

  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return { status: "error", message: "This link is no longer valid. Please request a new one." };
  }
  if (type === "recovery") {
    (await cookies()).set(RECOVERY_COOKIE, "1", { ...SESSION_COOKIE_OPTIONS, maxAge: 900 });
    redirect("/reset-password");
  }
  const store = await cookies();
  const next =
    nextFromEmail(formText(data, "next")) ?? nextFromEmail(store.get(NEXT_COOKIE)?.value);
  store.delete(NEXT_COOKIE);
  redirect(next && next !== "/dashboard" ? next : "/dashboard?notice=confirmed");
}

export async function signOut() {
  const supabase = await createSessionClient();
  // This device only: signing out on a shared computer should not end other sessions.
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/login");
}
