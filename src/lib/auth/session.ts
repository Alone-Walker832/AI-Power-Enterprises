import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";

/** The signed-in user, confirmed with Supabase (so a revoked session does not count). */
export const getUser = cache(async () => {
  const supabase = await createSessionClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

/**
 * Whether an administrator has blocked this account. The database refuses a blocked account its
 * data either way; this is what signs it out. An error (for example before migration 0011 has been
 * run) therefore does not lock everyone out.
 */
export const isBlocked = cache(async () => {
  const supabase = await createSessionClient();
  if (!supabase) return false;
  const { data } = await supabase.rpc("my_account_blocked");
  return data === true;
});

/** Call in every account page AND every account action: the proxy alone is not a guard. */
export async function requireUser(next = "/dashboard") {
  const supabase = await createSessionClient();
  const user = await getUser();
  if (!supabase || !user) redirect(`/login?next=${encodeURIComponent(next)}`);
  // A route handler, because a page cannot clear the session cookie.
  if (await isBlocked()) redirect("/auth/blocked");
  return { supabase, user };
}
