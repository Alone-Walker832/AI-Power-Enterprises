import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";
import { ADMIN_GATE_HEADER, ADMIN_SESSION_SECONDS, adminPath } from "./config";

/**
 * Stops anything that did not arrive through the secret path, and returns that path. Every admin
 * page and action calls this first: actions can be POSTed to any URL, and must not reveal the
 * path or do anything there.
 */
export async function adminGate(): Promise<string> {
  const path = adminPath();
  if (!path || (await headers()).get(ADMIN_GATE_HEADER) !== path) notFound();
  return path;
}

export type AdminStep = "login" | "verify" | "enroll" | "console";

type SignedOut = { step: "login"; supabase: SupabaseClient | null; user: null };
type SignedIn<S extends AdminStep> = { step: S; supabase: SupabaseClient; user: User };
type StateAt<S extends AdminStep> = S extends "login" ? SignedOut : SignedIn<S>;

export type AdminState = SignedOut | SignedIn<"verify"> | SignedIn<"enroll"> | SignedIn<"console">;

export const adminHref = (path: string, step: AdminStep | "recovery") =>
  step === "login" ? `/${path}` : `/${path}/${step}`;

export const verifiedTotp = (user: User) =>
  user.factors?.find((factor) => factor.factor_type === "totp" && factor.status === "verified");

/**
 * How far this session has got. Only "console" may see admin data (the database agrees).
 * Cached for one render, so a layout and its page ask Supabase once.
 */
export const adminState = cache(async (): Promise<AdminState> => {
  const supabase = await createSessionClient();
  const signedOut = { step: "login", supabase, user: null } as const;
  if (!supabase) return signedOut;

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return signedOut;

  const { data: role } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  // A signed-in customer sees the same sign-in form as anyone else.
  if (role?.role !== "admin") return signedOut;

  if (!verifiedTotp(user)) return { step: "enroll", supabase, user };

  const claims = (await supabase.auth.getClaims()).data?.claims;
  const methods = Array.isArray(claims?.amr) ? claims.amr : [];
  const verifiedAt = methods.reduce(
    (latest, entry) =>
      typeof entry === "object" && entry.method === "totp"
        ? Math.max(latest, entry.timestamp)
        : latest,
    0,
  );
  const fresh = Date.now() / 1000 - verifiedAt < ADMIN_SESSION_SECONDS;
  return claims?.aal === "aal2" && fresh
    ? { step: "console", supabase, user }
    : { step: "verify", supabase, user };
});

/** Sends the visitor to the step their session is at, unless they are already on it. */
export async function requireAdminStep<S extends AdminStep>(step: S) {
  const path = await adminGate();
  const state = await adminState();
  if (state.step !== step) redirect(adminHref(path, state.step));
  return { path, ...(state as StateAt<S>) };
}
