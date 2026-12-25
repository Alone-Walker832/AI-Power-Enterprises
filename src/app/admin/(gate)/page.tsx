import { ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/admin-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AccountsUnavailable } from "@/components/auth/unavailable";
import { requireAdminStep } from "@/lib/auth/admin";

export default async function Page() {
  const { supabase } = await requireAdminStep("login");
  if (!supabase) return <AccountsUnavailable />;
  return (
    <AuthCard
      icon={ShieldCheck}
      title="Platform console"
      subtitle="Sign in with your administrator account."
    >
      <AdminLoginForm />
    </AuthCard>
  );
}
