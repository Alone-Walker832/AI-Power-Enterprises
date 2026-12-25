import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfirmLinkForm } from "@/components/auth/account-forms";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Confirm | AI Power Enterprises" };

const TYPES = new Set(["signup", "email", "recovery", "invite", "email_change"]);

// The token is used only when the button is pressed, so a mail scanner that opens the link
// first does not spend it.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
}) {
  const { token_hash: tokenHash, type, next = "" } = await searchParams;
  if (!tokenHash || !type || !TYPES.has(type)) redirect("/login?error=link");

  return (
    <AuthShell variant="login">
      <AuthCard
        title={type === "recovery" ? "Reset your password" : "Confirm your email"}
        subtitle="Press continue to finish."
      >
        <ConfirmLinkForm type={type} tokenHash={tokenHash} next={next} />
      </AuthCard>
    </AuthShell>
  );
}
