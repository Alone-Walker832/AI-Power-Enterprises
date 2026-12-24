"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { saveAddress, updateProfile } from "@/app/dashboard/actions";
import { Field, FormAlert, SubmitButton } from "@/components/auth/form-parts";
import { IDLE, type FormState } from "@/lib/auth/schemas";

type Values = Partial<Record<string, string>>;

function useSavedToast(state: FormState) {
  useEffect(() => {
    if (state.status === "success" && state.message) toast.success(state.message);
  }, [state]);
}

export function ProfileForm({ initial }: { initial: Values }) {
  const [state, action] = useActionState(updateProfile, IDLE);
  useSavedToast(state);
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

export function AddressForm({ initial }: { initial: Values }) {
  const [state, action] = useActionState(saveAddress, IDLE);
  useSavedToast(state);
  const field = (name: string) => ({
    name,
    defaultValue: state.values?.[name] ?? initial[name] ?? "",
    error: state.errors?.[name],
  });

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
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
      <div className="space-y-3 sm:col-span-2">
        {state.status === "error" && <FormAlert status="error" message={state.message} />}
        <SubmitButton className="w-full sm:w-auto">Save address</SubmitButton>
      </div>
    </form>
  );
}
