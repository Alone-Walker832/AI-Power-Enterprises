/** Shared protection for public POST endpoints. */

/** A browser sends Origin on POST; a different host means another site is calling us. */
export function isCrossOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

/**
 * Best-effort limit per server instance, to slow down abuse cheaply. It is not a hard limit:
 * anything that must be enforced is enforced again in the database.
 */
export function createRateLimiter(max: number, windowMs = 60_000) {
  const hits = new Map<string, number[]>();
  return (request: Request): boolean => {
    const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const now = Date.now();
    const recent = (hits.get(client) ?? []).filter((time) => now - time < windowMs);
    recent.push(now);
    if (hits.size > 5000) hits.clear();
    hits.set(client, recent);
    return recent.length > max;
  };
}
