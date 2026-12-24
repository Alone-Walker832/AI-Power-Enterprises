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

/** Call in every account page AND every account action: the proxy alone is not a guard. */
export async function requireUser(next = "/dashboard") {
  const supabase = await createSessionClient();
  const user = await getUser();
  if (!supabase || !user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}
