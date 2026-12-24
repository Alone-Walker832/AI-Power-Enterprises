import { QrCode } from "lucide-react";
import { adminSignOut } from "@/app/admin/actions";
import { EnrollPanel } from "@/components/admin/admin-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { requireAdminStep } from "@/lib/auth/admin";

export default async function Page() {
  await requireAdminStep("enroll");
  return (
    <AuthCard
      icon={QrCode}
      title="Protect your account"
      subtitle="An authenticator app is required before you can open the console."
      footer={
        <form action={adminSignOut}>
          <button type="submit" className="hover:text-foreground hover:underline">
            Cancel and sign out
          </button>
        </form>
      }
    >
      <EnrollPanel />
    </AuthCard>
  );
}
