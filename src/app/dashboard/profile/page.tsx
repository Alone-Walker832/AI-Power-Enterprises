import { AddressForm, ProfileForm } from "@/components/dashboard/profile-forms";
import { requireUser } from "@/lib/auth/session";

/** Database nulls become empty inputs. */
const asText = (row: Record<string, unknown> | null) =>
  Object.fromEntries(Object.entries(row ?? {}).map(([key, value]) => [key, String(value ?? "")]));

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/profile");
  const [{ data: profile }, { data: address }] = await Promise.all([
    supabase.from("profiles").select("full_name, company, phone").eq("id", user.id).maybeSingle(),
    supabase
      .from("addresses")
      .select("full_name, phone, line1, line2, city, region, postal_code")
      .eq("user_id", user.id)
      .eq("is_default", true)
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">Profile</h1>
      <section className="rounded-3xl border border-border/70 bg-card p-6">
        <h2 className="font-display font-bold">Your details</h2>
        <p className="mb-4 text-sm break-all text-muted-foreground">{user.email}</p>
        <ProfileForm initial={asText(profile)} />
      </section>
      <section className="rounded-3xl border border-border/70 bg-card p-6">
        <h2 className="mb-4 font-display font-bold">Address</h2>
        <AddressForm initial={asText(address)} />
      </section>
    </div>
  );
}
