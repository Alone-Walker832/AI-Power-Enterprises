import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Database client with the public (anon) key: it can do only what row level security allows
 * a visitor. Returns null when Supabase is not configured, so the build and the site work
 * without it. Created per request, never at module load.
 */
export function createPublicClient() {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const anonKey = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8_000) }),
    },
  });
}
