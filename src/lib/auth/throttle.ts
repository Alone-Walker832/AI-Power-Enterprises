import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";
import { clientIp } from "./client-ip";

interface Limit {
  /** What is being limited, e.g. "login:ip". */
  scope: string;
  /** Who: an IP address, email or user id. Hashed before it is stored. */
  subject: string;
  max: number;
  windowSeconds: number;
}

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
export const UNAVAILABLE = "This is temporarily unavailable. Please try again shortly.";

const memory = new Map<string, { start: number; hits: number }>();

function memoryAllows(bucket: string, limit: Limit) {
  const now = Date.now();
  const entry = memory.get(bucket);
  if (!entry || now - entry.start >= limit.windowSeconds * 1000) {
    if (memory.size > 5000) memory.clear();
    memory.set(bucket, { start: now, hits: 1 });
    return true;
  }
  entry.hits += 1;
  return entry.hits <= limit.max;
}

export async function requestIp() {
  return clientIp(await headers());
}

/**
 * Counts one attempt against each limit in turn, in the database, stopping at the first one
 * exceeded: a blocked address must not keep using up another person's email allowance.
 * Returns null when allowed, or the message to show. `strict` paths (admin, recovery) refuse when the database cannot be asked;
 * the rest fall back to a per-instance counter.
 */
export async function throttle(
  limits: Limit[],
  { strict = false }: { strict?: boolean } = {},
): Promise<string | null> {
  const service = createServiceClient();
  for (const limit of limits) {
    const bucket = `${limit.scope}:${createHash("sha256").update(limit.subject).digest("hex")}`;
    let allowed: boolean | null = null;
    if (service) {
      const { data, error } = await service.rpc("consume_rate_limit", {
        p_bucket: bucket,
        p_max: limit.max,
        p_window_seconds: limit.windowSeconds,
      });
      if (error) console.error("[auth] throttle unavailable:", error.code ?? error.message);
      else allowed = data === true;
    }
    if (allowed === null) {
      if (strict) return UNAVAILABLE;
      allowed = memoryAllows(bucket, limit);
    }
    if (!allowed) return TOO_MANY;
  }
  return null;
}
