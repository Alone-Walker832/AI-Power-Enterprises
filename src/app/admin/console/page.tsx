import { LogOut, ShieldCheck, Smartphone } from "lucide-react";
import { adminSignOut } from "@/app/admin/actions";
import { RecoveryCodesPanel } from "@/components/admin/admin-forms";
import { Button } from "@/components/ui/button";
import { requireAdminStep } from "@/lib/auth/admin";
import { createServiceClient } from "@/lib/supabase/service";

/** Unused recovery codes. The table is readable only with the server key. */
async function remainingCodes(userId: string) {
  const service = createServiceClient();
  if (!service) return null;
  const { count, error } = await service
    .from("mfa_recovery_codes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("used_at", null);
  return error ? null : (count ?? 0);
}

export default async function Page() {
  const { user } = await requireAdminStep("console");

  return (
    <div className="w-full max-w-2xl animate-in space-y-4 fade-in slide-in-from-bottom-3 duration-500 fill-mode-both">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border/70 bg-card/90 p-6 shadow-xl shadow-primary/10">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold">Platform console</h1>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <form action={adminSignOut}>
          <Button type="submit" variant="outline" className="rounded-xl">
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </form>
      </div>

      <section className="rounded-3xl border border-border/70 bg-card/90 p-6">
        <h2 className="flex items-center gap-2 font-display font-bold">
          <Smartphone className="size-4 text-primary" aria-hidden="true" /> Authenticator
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Two-step verification is on. The code is asked for at sign-in and again after 12 hours.
        </p>
      </section>

      <section className="rounded-3xl border border-border/70 bg-card/90 p-6">
        <h2 className="mb-3 font-display font-bold">Recovery codes</h2>
        <RecoveryCodesPanel remaining={await remainingCodes(user.id)} />
      </section>
    </div>
  );
}
