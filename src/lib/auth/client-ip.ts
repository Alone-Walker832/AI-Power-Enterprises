/** The visitor's address as reported by the hosting platform (Vercel overwrites this header). */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "127.0.0.1"
  );
}
