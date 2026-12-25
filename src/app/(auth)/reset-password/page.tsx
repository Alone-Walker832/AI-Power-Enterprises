import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ResetPasswordForm } from "@/components/auth/account-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthShell } from "@/components/auth/auth-shell";
import { AccountsUnavailable } from "@/components/auth/unavailable";
import { verifiedTotp } from "@/lib/auth/admin";
import { isAuthConfigured } from "@/lib/auth/config";
import { RECOVERY_COOKIE } from "@/lib/auth/recovery-cookie";
import { getUser } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New password | AI Power Enterprises" };

export default async function Page() {
  if (!isAuthConfigured()) {
    return (
      <AuthShell variant="login">
        <AccountsUnavailable />
      </AuthShell>
    );
  }
  const user = await getUser();

  if (!user || !(await cookies()).has(RECOVERY_COOKIE)) {
    return (
      <AuthShell variant="login">
        <AuthCard
          title="This link has expired"
          subtitle="Password reset links work once and only for a short time."
        >
          <Link
            href="/forgot-password"
            className="flex h-11 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
          >
            Request a new link
          </Link>
        </AuthCard>
      </AuthShell>
    );
  }

  const supabase = await createSessionClient();
  const aal = (await supabase?.auth.getClaims())?.data?.claims.aal;
  return (
    <AuthShell variant="login">
      <AuthCard title="Choose a new password" subtitle={user.email ?? ""}>
        <ResetPasswordForm needsCode={Boolean(verifiedTotp(user)) && aal !== "aal2"} />
      </AuthCard>
    </AuthShell>
  );
}
