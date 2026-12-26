"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { saveAddress, updateProfile } from "@/app/dashboard/actions";
import { Field, FormAlert, SubmitButton } from "@/components/auth/form-parts";
import { IDLE, type FormState } from "@/lib/auth/form-state";

type Values = Partial<Record<string, string>>;

/**
 * A form action that reports success as soon as the answer arrives, not from an effect: saving the
 * first address takes its form off the page, and it must still be reported.
 */
function useSaving(save: (state: FormState, data: FormData) => Promise<FormState>) {
  return useActionState(async (previous: FormState, data: FormData) => {
    const result = await save(previous, data);
    if (result.status === "success" && result.message) toast.success(result.message);
    return result;
  }, IDLE);
}

export function ProfileForm({ initial }: { initial: Values }) {
  const [state, action] = useSaving(updateProfile);
  const value = (name: string) => state.values?.[name] ?? initial[name] ?? "";
  const field = (name: string) => ({
    name,
    defaultValue: value(name),
    error: state.errors?.[name],
  });

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field
        label="Full name"
        autoComplete="name"
        required
        maxLength={120}
        {...field("full_name")}
      />
      <Field label="Phone" type="tel" autoComplete="tel" maxLength={20} {...field("phone")} />
      <div className="sm:col-span-2">
        <Field
          label="Company (optional)"
          autoComplete="organization"
          maxLength={160}
          {...field("company")}
        />
      </div>
      <div className="space-y-3 sm:col-span-2">
        {state.status === "error" && <FormAlert status="error" message={state.message} />}
        <SubmitButton className="w-full sm:w-auto">Save profile</SubmitButton>
      </div>
    </form>
  );
}

/** A new address, or the one with "id". "onSaved" is where to go once it is stored. */
export function AddressForm({
  initial,
  id,
  isDefault,
  onSaved,
}: {
  initial: Values;
  id?: string;
  isDefault?: boolean;
  onSaved: string;
}) {
  const router = useRouter();
  const [state, action] = useSaving(saveAddress);
  useEffect(() => {
    if (state.status === "success") router.replace(onSaved, { scroll: false });
  }, [state, router, onSaved]);
  const field = (name: string) => ({
    name,
    defaultValue: state.values?.[name] ?? initial[name] ?? "",
    error: state.errors?.[name],
  });

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      {id && <input type="hidden" name="id" value={id} />}
      <div className="sm:col-span-2">
        <Field label="Label, such as Office (optional)" maxLength={60} {...field("label")} />
      </div>
      <Field
        label="Recipient name"
        autoComplete="name"
        required
        maxLength={120}
        {...field("full_name")}
      />
      <Field
        label="Recipient phone"
        type="tel"
        autoComplete="tel"
        required
        maxLength={20}
        {...field("phone")}
      />
      <div className="sm:col-span-2">
        <Field
          label="Street address"
          autoComplete="address-line1"
          required
          maxLength={200}
          {...field("line1")}
        />
      </div>
      <div className="sm:col-span-2">
        <Field
          label="Area or floor (optional)"
          autoComplete="address-line2"
          maxLength={200}
          {...field("line2")}
        />
      </div>
      <Field
        label="City"
        autoComplete="address-level2"
        required
        maxLength={80}
        {...field("city")}
      />
      <Field
        label="Province (optional)"
        autoComplete="address-level1"
        maxLength={80}
        {...field("region")}
      />
      <Field
        label="Postal code (optional)"
        autoComplete="postal-code"
        maxLength={20}
        {...field("postal_code")}
      />
      {!isDefault && (
        <label className="flex items-center gap-2 self-end pb-3 text-sm">
          <input type="checkbox" name="is_default" className="size-4 accent-primary" />
          Use as my default address
        </label>
      )}
      <div className="space-y-3 sm:col-span-2">
        {state.status === "error" && <FormAlert status="error" message={state.message} />}
        <SubmitButton className="w-full sm:w-auto">Save address</SubmitButton>
      </div>
    </form>
  );
}
