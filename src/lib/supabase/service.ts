import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/auth/config";

/**
 * Full database access that ignores row level security. Use only after the caller has been
 * authorised, or for work no visitor may do (throttle counters, recovery codes, audit log).
 */
export function createServiceClient() {
  const config = supabaseConfig();
  const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!config || !serviceKey) return null;
  return createClient(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(10_000) }),
    },
  });
}
