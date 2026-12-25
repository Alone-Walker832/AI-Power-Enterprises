import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/account-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthShell } from "@/components/auth/auth-shell";
import { AccountsUnavailable } from "@/components/auth/unavailable";
import { isAuthConfigured } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Forgot password | AI Power Enterprises" };

export default function Page() {
  if (!isAuthConfigured()) {
    return (
      <AuthShell variant="login">
        <AccountsUnavailable />
      </AuthShell>
    );
  }
  return (
    <AuthShell variant="login">
      <AuthCard
        title="Forgot your password?"
        subtitle="Enter your email and we will send you a reset link."
        footer={
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        }
      >
        <ForgotPasswordForm />
      </AuthCard>
    </AuthShell>
  );
}
