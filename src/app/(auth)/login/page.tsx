import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/account-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthShell } from "@/components/auth/auth-shell";
import { AccountsUnavailable } from "@/components/auth/unavailable";
import { isAuthConfigured } from "@/lib/auth/config";
import { isGoogleEnabled } from "@/lib/auth/providers";
import { safeNextPath } from "@/lib/auth/redirects";
import { getUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in | AI Power Enterprises" };

const NOTICES: Record<string, string> = {
  link: "That link did not work. It may have expired, or been opened in another browser.",
  google: "Google sign-in is not available right now.",
  blocked: "This account has been suspended. Please contact us.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!isAuthConfigured()) {
    return (
      <AuthShell variant="login">
        <AccountsUnavailable />
      </AuthShell>
    );
  }
  const { next, error } = await searchParams;
  if (await getUser()) redirect(safeNextPath(next));

  return (
    <AuthShell variant="login">
      <AuthCard
        title="Welcome back"
        subtitle="Sign in to your AI Power account."
        footer={
          <>
            New here?{" "}
            <Link
              href={next ? `/signup?next=${encodeURIComponent(safeNextPath(next))}` : "/signup"}
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </>
        }
      >
        <LoginForm
          next={safeNextPath(next)}
          google={await isGoogleEnabled()}
          notice={error ? NOTICES[error] : undefined}
        />
      </AuthCard>
    </AuthShell>
  );
}
