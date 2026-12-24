import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/account-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AccountsUnavailable } from "@/components/auth/unavailable";
import { isAuthConfigured } from "@/lib/auth/config";
import { isGoogleEnabled } from "@/lib/auth/providers";
import { getUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create account | AI Power Enterprises" };

export default async function Page() {
  if (!isAuthConfigured()) return <AccountsUnavailable />;
  if (await getUser()) redirect("/dashboard");

  return (
    <AuthCard
      icon={UserPlus}
      title="Create your account"
      subtitle="Manage your details and requests in one place."
      footer={
        <>
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm google={await isGoogleEnabled()} />
    </AuthCard>
  );
}
