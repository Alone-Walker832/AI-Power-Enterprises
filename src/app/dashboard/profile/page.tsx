import { MapPin, Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteAddress, setDefaultAddress } from "@/app/dashboard/actions";
import { ActionButton } from "@/components/dashboard/action-button";
import { AddressForm, ProfileForm } from "@/components/dashboard/profile-forms";
import { PageTitle, Pill } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Profile | AI Power Enterprises" };

/** Database nulls become empty inputs. */
const asText = (row: Record<string, unknown> | null) =>
  Object.fromEntries(Object.entries(row ?? {}).map(([key, value]) => [key, String(value ?? "")]));

type Address = {
  id: string;
  label: string | null;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postal_code: string | null;
  is_default: boolean;
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; add?: string }>;
}) {
  const { supabase, user } = await requireUser("/dashboard/profile");
  const { edit, add } = await searchParams;
  const [{ data: profile }, { data, error }] = await Promise.all([
    supabase.from("profiles").select("full_name, company, phone").eq("id", user.id).maybeSingle(),
    supabase
      .from("addresses")
      .select("id, label, full_name, phone, line1, line2, city, region, postal_code, is_default")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at"),
  ]);
  if (error) throw new Error("Your addresses could not be read.");
  const addresses = (data ?? []) as Address[];
  const editing = addresses.find((address) => address.id === edit);
  const adding = !editing && (add === "1" || addresses.length === 0);

  return (
    <div className="space-y-5">
      <PageTitle title="Profile" intro={<span className="break-all">{user.email}</span>} />
      <section className="surface-card p-5 sm:p-6" aria-labelledby="details-title">
        <h2 id="details-title" className="mb-4 font-display font-bold">
          Your details
        </h2>
        <ProfileForm initial={asText(profile)} />
      </section>

      <section className="space-y-3" aria-labelledby="addresses-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="addresses-title" className="font-display text-lg font-bold">
            Addresses
          </h2>
          {!adding && !editing && (
            <Button asChild variant="outline" className="h-11 rounded-xl">
              <Link href="/dashboard/profile?add=1" scroll={false}>
                <Plus aria-hidden="true" /> Add address
              </Link>
            </Button>
          )}
        </div>

        {(adding || editing) && (
          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-display font-bold">{editing ? "Edit address" : "New address"}</h3>
              {addresses.length > 0 && (
                <Link
                  href="/dashboard/profile"
                  scroll={false}
                  className="text-sm font-semibold text-primary"
                >
                  Cancel
                </Link>
              )}
            </div>
            <AddressForm
              key={editing?.id ?? "new"}
              initial={asText(editing ?? null)}
              {...(editing && { id: editing.id, isDefault: editing.is_default })}
              onSaved="/dashboard/profile"
            />
          </div>
        )}

        {addresses.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {addresses.map((address) => (
              <li key={address.id} className="surface-card flex min-w-0 flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold">
                    <MapPin className="size-4 text-primary" aria-hidden="true" />
                    {address.label || "Address"}
                  </p>
                  {address.is_default && <Pill tone="info">Default</Pill>}
                </div>
                <p className="flex-1 text-sm break-words text-muted-foreground">
                  {address.full_name} · {address.phone}
                  <br />
                  {[address.line1, address.line2, address.city, address.region, address.postal_code]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/dashboard/profile?edit=${address.id}`} scroll={false}>
                      <Pencil aria-hidden="true" /> Edit
                    </Link>
                  </Button>
                  {!address.is_default && (
                    <ActionButton
                      variant="ghost"
                      size="sm"
                      action={setDefaultAddress.bind(null, address.id)}
                    >
                      Set as default
                    </ActionButton>
                  )}
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    confirm="Remove this address?"
                    action={deleteAddress.bind(null, address.id)}
                  >
                    Delete
                  </ActionButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
