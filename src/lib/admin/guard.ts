import "server-only";
import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireAdminStep } from "@/lib/auth/admin";
import { dbMessage } from "./errors";
import { failed, type ActionResult } from "./result";

/**
 * Every dashboard page and action calls this. It 404s anything that did not come through the
 * secret path, and redirects anyone who is not an administrator verified with the authenticator.
 * Row level security checks the same thing again for every statement.
 */
export async function requireAdmin() {
  const { path, supabase, user } = await requireAdminStep("console");
  return { path, supabase, user, home: `/${path}/console` };
}

export type AdminContext = Awaited<ReturnType<typeof requireAdmin>>;

/** Runs an action for a verified administrator and turns failures into a message. */
export async function adminAction<T extends ActionResult>(
  work: (context: AdminContext) => Promise<T>,
): Promise<T | ActionResult> {
  const context = await requireAdmin();
  try {
    const result = await work(context);
    // Draw the screen again from the database. Not after a failure: an edit form would take the
    // newer version number and the next save would silently overwrite the other person's change.
    if (result.status === "success" && result.message) refresh();
    return result;
  } catch (error) {
    // redirect() and notFound() work by throwing; let Next.js handle those.
    unstable_rethrow(error);
    const code = (error as { code?: string }).code;
    console.error("[admin] action failed:", code ?? (error as Error).message);
    return failed(dbMessage(error));
  }
}
