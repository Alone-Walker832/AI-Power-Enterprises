import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { SESSION_COOKIE_OPTIONS, supabaseConfig } from "@/lib/auth/config";
import { clientIp } from "@/lib/auth/client-ip";

async function clientWithCookies(url: string, key: string, extraHeaders?: Record<string, string>) {
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the session for them.
        }
      },
    },
    global: {
      ...(extraHeaders && { headers: extraHeaders }),
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(10_000) }),
    },
  });
}

/**
 * The database as the signed-in visitor: row level security decides what it can do.
 * Returns null when Supabase is not configured. Create one per request.
 */
export async function createSessionClient() {
  const config = supabaseConfig();
  return config ? clientWithCookies(config.url, config.anonKey) : null;
}

/**
 * For sign-in, sign-up and password calls only, never for data. Supabase rate limits these by IP
 * address, and from a server every visitor shares one. With a new-style secret key
 * (sb_secret_...) and "IP address forwarding" switched on, the visitor's own address is used.
 */
export async function createAuthClient() {
  const config = supabaseConfig();
  if (!config) return null;
  const secretKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secretKey?.startsWith("sb_secret_")) return clientWithCookies(config.url, config.anonKey);
  return clientWithCookies(config.url, secretKey, {
    "sb-forwarded-for": clientIp(await headers()),
  });
}
