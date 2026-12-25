/** Only same-site paths are followed after sign-in, so a crafted link cannot send people away. */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//"))
    return fallback;
  // Browsers treat a backslash like a slash, and drop tabs and newlines inside a URL.
  if ([...value].some((char) => char === "\\" || char.charCodeAt(0) < 32)) return fallback;
  return value;
}

/**
 * Where an emailed link should end. The email template may pass the address the sign-up asked to
 * return to ({{ .RedirectTo }}); only a path on this site is ever taken from it.
 */
export function nextFromEmail(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  let path = value;
  if (!value.startsWith("/")) {
    try {
      path = new URL(value).searchParams.get("next") ?? "";
    } catch {
      return null;
    }
  }
  return safeNextPath(path, "") || null;
}
