import "server-only";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";
import { clientIp } from "./client-ip";

export type SecurityAction =
  | "admin.login.success"
  | "admin.login.failure"
  | "admin.mfa.enrolled"
  | "admin.mfa.failure"
  | "admin.mfa.reset"
  | "admin.recovery.used"
  | "admin.recovery.failure"
  | "admin.recovery.generated";

/** Writes to the append-only activity log. A logging failure never blocks the user. */
export async function logSecurityEvent(
  action: SecurityAction,
  actorId: string | null,
  details: Record<string, string | number> = {},
) {
  const service = createServiceClient();
  if (!service) return;
  const requestHeaders = await headers();
  const { error } = await service.from("admin_activity_log").insert({
    actor_id: actorId,
    action,
    entity: "auth",
    entity_id: actorId,
    details: {
      ...details,
      ip: clientIp(requestHeaders),
      agent: (requestHeaders.get("user-agent") ?? "").slice(0, 160),
    },
  });
  if (error) console.error("[auth] audit log not written:", error.code ?? error.message);
}
