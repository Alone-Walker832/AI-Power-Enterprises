import type { ReactNode } from "react";
import { ConsoleShell } from "@/components/admin/console-shell";
import { requireAdmin } from "@/lib/admin/guard";

/**
 * The frame of the dashboard. A layout is not re-run on every navigation, so it guards nothing
 * on its own: every page and action calls requireAdmin() itself.
 */
export default async function Layout({ children }: { children: ReactNode }) {
  const { home, supabase, user } = await requireAdmin();
  const { data } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  return (
    <ConsoleShell base={home} adminName={data?.full_name || user.email || "Administrator"}>
      {children}
    </ConsoleShell>
  );
}
