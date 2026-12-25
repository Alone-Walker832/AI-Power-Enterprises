import { getContact } from "@/lib/public-data";
import { AuthCard } from "./auth-card";

/** Shown when the site is running without a database. */
export async function AccountsUnavailable() {
  const contact = await getContact();
  return (
    <AuthCard
      title="Accounts are not available yet"
      subtitle="Please contact us and we will help you directly."
    >
      <a
        href={contact.telHref}
        className="flex h-11 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
      >
        Call {contact.phone}
      </a>
    </AuthCard>
  );
}
