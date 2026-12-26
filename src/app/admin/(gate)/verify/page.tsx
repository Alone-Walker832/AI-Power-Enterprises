import Link from "next/link";
import { adminSignOut } from "@/app/admin/actions";
import { VerifyForm } from "@/components/admin/admin-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { adminHref, requireAdminStep } from "@/lib/auth/admin";

export default async function Page() {
  const { path } = await requireAdminStep("verify");
  return (
    <AuthCard
      title="Platform console"
      subtitle="Enter the code from your authenticator app."
      footer={
        <div className="space-y-2">
          <Link
            href={adminHref(path, "recovery")}
            prefetch={false}
            className="inline-flex min-h-6 items-center font-semibold text-primary hover:underline"
          >
            Use a recovery code
          </Link>
          <form action={adminSignOut}>
            <button
              type="submit"
              className="inline-flex min-h-6 items-center hover:text-foreground hover:underline"
            >
              Sign in as someone else
            </button>
          </form>
        </div>
      }
    >
      <VerifyForm />
    </AuthCard>
  );
}
