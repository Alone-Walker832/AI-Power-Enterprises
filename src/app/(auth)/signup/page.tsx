import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/account-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthShell } from "@/components/auth/auth-shell";
import { AccountsUnavailable } from "@/components/auth/unavailable";
import { isAuthConfigured } from "@/lib/auth/config";
import { isGoogleEnabled } from "@/lib/auth/providers";
import { safeNextPath } from "@/lib/auth/redirects";
import { getUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create account | AI Power Enterprises" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!isAuthConfigured()) {
    return (
      <AuthShell variant="signup">
        <AccountsUnavailable />
      </AuthShell>
    );
  }
  const raw = (await searchParams).next;
  const next = safeNextPath(raw);
  if (await getUser()) redirect(next);

  return (
    <AuthShell variant="signup">
      <AuthCard
        title="Create your account"
        subtitle="Manage your details and requests in one place."
        footer={
          <>
            Already registered?{" "}
            <Link
              href={raw ? `/login?next=${encodeURIComponent(next)}` : "/login"}
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </>
        }
      >
        <SignupForm next={next} google={await isGoogleEnabled()} />
      </AuthCard>
    </AuthShell>
  );
}
