import { CloudOff } from "lucide-react";
import { company, telLink } from "@/data/companyData";
import { AuthCard } from "./auth-card";

/** Shown when the site is running without a database. */
export function AccountsUnavailable() {
  return (
    <AuthCard
      icon={CloudOff}
      title="Accounts are not available yet"
      subtitle="Please contact us and we will help you directly."
    >
      <a
        href={telLink()}
        className="flex h-11 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
      >
        Call {company.phone}
      </a>
    </AuthCard>
  );
}
