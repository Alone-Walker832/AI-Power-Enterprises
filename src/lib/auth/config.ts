/**
 * Authentication settings read from the environment at run time. Imported by the proxy and by
 * server code only; client components must never import this file.
 */

export function supabaseConfig() {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const anonKey = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];
  return url && anonKey ? { url, anonKey } : null;
}

export const isAuthConfigured = () => supabaseConfig() !== null;

/** Session cookies are only ever read by the server, so scripts in the page cannot see them. */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

/** How long an authenticator code keeps the admin area open before it is asked for again. */
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

/** Set by the proxy on requests that arrived through the admin path. Stripped from all others. */
export const ADMIN_GATE_HEADER = "x-ape-admin-gate";

const RESERVED = new Set([
  "about",
  "admin",
  "api",
  "auth",
  "blog",
  "cctv",
  "clients",
  "contact",
  "dashboard",
  "datacenter",
  "forgot-password",
  "login",
  "managed-services",
  "networking",
  "products",
  "reset-password",
  "servers",
  "services",
  "signup",
  "sla",
  "storage",
]);

let warned = false;

/**
 * The secret first path segment of the admin area, or null when the admin area is switched off.
 * It must be 8 to 64 characters of a-z, 0-9 and hyphens, and not a public page name.
 */
export function adminPath(): string | null {
  const value = (process.env["ADMIN_PATH"] ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (/^[a-z0-9][a-z0-9-]{7,63}$/.test(value) && !RESERVED.has(value)) return value;
  if (!warned) {
    warned = true;
    console.warn(
      value
        ? "[auth] ADMIN_PATH is invalid (use 8-64 characters: a-z, 0-9, hyphen). The admin area is off."
        : "[auth] ADMIN_PATH is not set. The admin area is off.",
    );
  }
  return null;
}
