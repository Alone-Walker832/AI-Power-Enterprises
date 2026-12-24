"use server";

/**
 * Admin sign-in actions. Every one calls adminGate() first: a server action can be POSTed to any
 * URL, so it must do nothing, and reveal nothing, unless it came through the admin path.
 */
import { redirect } from "next/navigation";
import { adminGate, adminHref, adminState, verifiedTotp } from "@/lib/auth/admin";
import { logSecurityEvent } from "@/lib/auth/audit";
import {
  generateRecoveryCodes,
  hashRecoveryCode,
  verifyRecoveryCode,
} from "@/lib/auth/recovery-codes";
import {
  fieldErrors,
  formText,
  loginSchema,
  recoverySchema,
  totpSchema,
  type FormState,
} from "@/lib/auth/schemas";
import { requestIp, throttle, TOO_MANY, UNAVAILABLE } from "@/lib/auth/throttle";
import { createAuthClient, createSessionClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

const INVALID = "Invalid email or password.";
const WRONG_CODE = "That code is not correct. Codes change every 30 seconds.";

export interface EnrollState extends FormState {
  factor?: { id: string; qr: string; secret: string };
}

export interface CodesState extends FormState {
  codes?: string[];
}

export async function adminLogin(_: FormState, data: FormData): Promise<FormState> {
  const path = await adminGate();
  const values = { email: formText(data, "email") };
  const parsed = loginSchema.safeParse({ ...values, password: formText(data, "password") });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const auth = await createAuthClient();
  if (!auth) return { status: "error", message: UNAVAILABLE, values };

  const ip = await requestIp();
  const { email, password } = parsed.data;
  const limited = await throttle(
    [
      { scope: "admin-login:ip", subject: ip, max: 10, windowSeconds: 900 },
      { scope: "admin-login:email", subject: email, max: 10, windowSeconds: 900 },
    ],
    { strict: true },
  );
  if (limited) return { status: "error", message: limited, values };

  const { data: signedIn, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !signedIn.user) {
    await logSecurityEvent("admin.login.failure", null, { email });
    const message = error?.status === 429 ? TOO_MANY : INVALID;
    return { status: "error", message, values };
  }

  const supabase = await createSessionClient();
  const { data: role } = await supabase!
    .from("user_roles")
    .select("role")
    .eq("user_id", signedIn.user.id)
    .maybeSingle();
  if (role?.role !== "admin") {
    // Same answer as a wrong password: this form must not say which accounts are admins.
    await supabase!.auth.signOut({ scope: "local" });
    await logSecurityEvent("admin.login.failure", signedIn.user.id, { email });
    return { status: "error", message: INVALID, values };
  }

  await logSecurityEvent("admin.login.success", signedIn.user.id, { step: "password" });
  redirect(adminHref(path, verifiedTotp(signedIn.user) ? "verify" : "enroll"));
}

export async function adminVerify(_: FormState, data: FormData): Promise<FormState> {
  const path = await adminGate();
  const state = await adminState();
  if (state.step !== "verify") redirect(adminHref(path, state.step));

  const code = totpSchema.safeParse(formText(data, "code"));
  if (!code.success) return { status: "error", errors: { code: "Enter the 6-digit code." } };

  const limited = await throttle(
    [{ scope: "totp", subject: state.user.id, max: 8, windowSeconds: 300 }],
    { strict: true },
  );
  if (limited) return { status: "error", message: limited };

  const factor = verifiedTotp(state.user)!;
  const { error } = await state.supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: code.data,
  });
  if (error) {
    await logSecurityEvent("admin.mfa.failure", state.user.id);
    return { status: "error", errors: { code: error.status === 429 ? TOO_MANY : WRONG_CODE } };
  }
  await logSecurityEvent("admin.login.success", state.user.id, { step: "authenticator" });
  redirect(adminHref(path, "console"));
}

/** Creates a new authenticator factor and returns its QR code, to be shown once. */
export async function startEnrollment(): Promise<EnrollState> {
  const path = await adminGate();
  const state = await adminState();
  if (state.step !== "enroll") redirect(adminHref(path, state.step));

  // An abandoned earlier attempt would block the new one.
  for (const factor of state.user.factors ?? []) {
    if (factor.status === "unverified") {
      await state.supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }
  const { data, error } = await state.supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Authenticator ${new Date().toISOString().slice(0, 16)}`,
  });
  if (error || !data) {
    console.error("[auth] enrollment failed:", error?.code ?? error?.status);
    return { status: "error", message: UNAVAILABLE };
  }
  return {
    status: "idle",
    factor: { id: data.id, qr: data.totp.qr_code, secret: data.totp.secret },
  };
}

export async function confirmEnrollment(
  previous: EnrollState,
  data: FormData,
): Promise<EnrollState> {
  const path = await adminGate();
  const state = await adminState();
  if (state.step !== "enroll") redirect(adminHref(path, state.step));

  const code = totpSchema.safeParse(formText(data, "code"));
  const factorId = formText(data, "factorId");
  if (!code.success) return { ...previous, errors: { code: "Enter the 6-digit code." } };

  const limited = await throttle(
    [{ scope: "totp", subject: state.user.id, max: 8, windowSeconds: 300 }],
    { strict: true },
  );
  if (limited) return { ...previous, status: "error", message: limited };

  const { error } = await state.supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: code.data,
  });
  if (error) return { ...previous, errors: { code: WRONG_CODE } };

  await logSecurityEvent("admin.mfa.enrolled", state.user.id);
  redirect(adminHref(path, "console"));
}

/**
 * Lost authenticator: a password-verified admin spends one recovery code, the server removes the
 * old factors, and a new authenticator must be set up before anything else is reachable.
 */
export async function redeemRecoveryCode(_: FormState, data: FormData): Promise<FormState> {
  const path = await adminGate();
  const state = await adminState();
  if (state.step !== "verify") redirect(adminHref(path, state.step));

  const code = recoverySchema.safeParse(formText(data, "code"));
  if (!code.success) return { status: "error", errors: fieldErrors(code.error) };

  const service = createServiceClient();
  if (!service) return { status: "error", message: UNAVAILABLE };
  const userId = state.user.id;
  const limited = await throttle(
    [
      { scope: "recovery:user", subject: userId, max: 5, windowSeconds: 900 },
      { scope: "recovery:ip", subject: await requestIp(), max: 10, windowSeconds: 3600 },
    ],
    { strict: true },
  );
  if (limited) return { status: "error", message: limited };

  const { data: rows, error } = await service
    .from("mfa_recovery_codes")
    .select("id, code_hash")
    .eq("user_id", userId)
    .is("used_at", null);
  if (error) return { status: "error", message: UNAVAILABLE };

  let match: string | null = null;
  for (const row of rows) {
    if (await verifyRecoveryCode(code.data, row.code_hash as string)) match = row.id as string;
  }
  // "used_at is null" in the update makes the code single-use even under parallel requests.
  const { data: spent } = match
    ? await service
        .from("mfa_recovery_codes")
        .update({ used_at: new Date().toISOString() })
        .eq("id", match)
        .is("used_at", null)
        .select("id")
    : { data: null };
  if (!spent?.length) {
    await logSecurityEvent("admin.recovery.failure", userId);
    return { status: "error", errors: { code: "That recovery code is not valid." } };
  }
  await logSecurityEvent("admin.recovery.used", userId);

  for (const factor of state.user.factors ?? []) {
    const removed = await service.auth.admin.mfa.deleteFactor({ id: factor.id, userId });
    if (removed.error) {
      console.error("[auth] factor not removed:", removed.error.code ?? removed.error.status);
      return { status: "error", message: UNAVAILABLE };
    }
  }
  await logSecurityEvent("admin.mfa.reset", userId);
  await state.supabase.auth.signOut({ scope: "others" });
  redirect(adminHref(path, "enroll"));
}

/** Replaces all recovery codes. The plain codes are returned once and never stored. */
export async function regenerateRecoveryCodes(): Promise<CodesState> {
  const path = await adminGate();
  const state = await adminState();
  if (state.step !== "console") redirect(adminHref(path, state.step));

  const service = createServiceClient();
  if (!service) return { status: "error", message: UNAVAILABLE };
  const limited = await throttle(
    [{ scope: "recovery-generate", subject: state.user.id, max: 5, windowSeconds: 3600 }],
    { strict: true },
  );
  if (limited) return { status: "error", message: limited };

  const codes = generateRecoveryCodes();
  const hashes = await Promise.all(codes.map(hashRecoveryCode));
  const removed = await service.from("mfa_recovery_codes").delete().eq("user_id", state.user.id);
  const added = removed.error
    ? removed
    : await service
        .from("mfa_recovery_codes")
        .insert(hashes.map((code_hash) => ({ user_id: state.user.id, code_hash })));
  if (added.error) return { status: "error", message: UNAVAILABLE };

  await logSecurityEvent("admin.recovery.generated", state.user.id);
  return { status: "success", codes };
}

export async function adminSignOut() {
  const path = await adminGate();
  const supabase = await createSessionClient();
  await supabase?.auth.signOut({ scope: "local" });
  redirect(adminHref(path, "login"));
}
