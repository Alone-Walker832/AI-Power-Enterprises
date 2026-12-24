import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { redirect } from "next/navigation";
import { RecoveryForm } from "@/components/admin/admin-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { adminGate, adminHref, adminState } from "@/lib/auth/admin";

export default async function Page() {
  const path = await adminGate();
  const { step } = await adminState();
  // Recovery needs the password step done and an authenticator that cannot be used.
  if (step !== "verify") redirect(adminHref(path, step));

  return (
    <AuthCard
      icon={LifeBuoy}
      title="Lost your authenticator?"
      subtitle="Enter one of your recovery codes. You will then set up a new authenticator."
      footer={
        <Link
          href={adminHref(path, "verify")}
          prefetch={false}
          className="font-semibold text-primary hover:underline"
        >
          Back
        </Link>
      }
    >
      <RecoveryForm />
    </AuthCard>
  );
}
