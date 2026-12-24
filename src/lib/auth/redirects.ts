/** Only same-site paths are followed after sign-in, so a crafted link cannot send people away. */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//"))
    return fallback;
  // Browsers treat a backslash like a slash, and drop tabs and newlines inside a URL.
  if ([...value].some((char) => char === "\\" || char.charCodeAt(0) < 32)) return fallback;
  return value;
}
