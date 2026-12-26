"use client";

import { Banknote, Building2, Smartphone, Truck, type LucideIcon } from "lucide-react";
import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "@/components/auth/form-parts";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/admin/order-status";
import { IDLE } from "@/lib/auth/form-state";
import { placeOrder } from "@/lib/orders/actions";
import { PAYMENT_LABELS } from "@/lib/orders/shared";

const ICONS: Record<PaymentMethod, LucideIcon> = {
  easypaisa: Smartphone,
  jazzcash: Smartphone,
  bank_transfer: Building2,
  cash_on_delivery: Truck,
};

export function CheckoutForm({ initial }: { initial: Partial<Record<string, string>> }) {
  const [state, action] = useActionState(placeOrder, IDLE);
  const value = (name: string) => state.values?.[name] ?? initial[name] ?? "";
  const field = (name: string) => ({
    name,
    defaultValue: value(name),
    error: state.errors?.[name],
  });
  const noteError = state.errors?.["note"];
  const methodError = state.errors?.["payment_method"];

  return (
    <form action={action} className="space-y-6" noValidate>
      <fieldset className="surface-card p-5 sm:p-6">
        <legend className="sr-only">Contact and delivery details</legend>
        <h2 className="font-display text-lg font-bold">Contact and delivery details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            autoComplete="name"
            required
            maxLength={120}
            {...field("name")}
          />
          <Field
            label="Phone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={20}
            {...field("phone")}
          />
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            {...field("email")}
          />
          <Field
            label="Company (optional)"
            autoComplete="organization"
            maxLength={160}
            {...field("company")}
          />
          <div className="sm:col-span-2">
            <Field
              label="Street address"
              autoComplete="street-address"
              required
              maxLength={300}
              {...field("address")}
            />
          </div>
          <Field
            label="City"
            autoComplete="address-level2"
            required
            maxLength={80}
            {...field("city")}
          />
          <div className="sm:col-span-2">
            <label htmlFor="note" className="text-sm font-medium">
              Note (optional)
            </label>
            <textarea
              id="note"
              name="note"
              rows={3}
              maxLength={2000}
              defaultValue={value("note")}
              key={value("note")}
              aria-invalid={Boolean(noteError)}
              aria-describedby={noteError ? "note-error" : undefined}
              className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
            {noteError && (
              <p id="note-error" className="mt-1 text-xs text-destructive">
                {noteError}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset
        className="surface-card p-5 sm:p-6"
        aria-describedby={methodError ? "method-error" : undefined}
      >
        <legend className="sr-only">Payment method</legend>
        <h2 className="font-display text-lg font-bold">Payment method</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Nothing is charged now. We agree the price with you first.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {PAYMENT_METHODS.map((method) => {
            const Icon = ICONS[method] ?? Banknote;
            return (
              <label
                key={method}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-primary/10"
              >
                <input
                  key={value("payment_method")}
                  type="radio"
                  name="payment_method"
                  value={method}
                  required
                  defaultChecked={value("payment_method") === method}
                  className="size-4 accent-primary"
                />
                <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="text-sm font-semibold">{PAYMENT_LABELS[method]}</span>
              </label>
            );
          })}
        </div>
        {methodError && (
          <p id="method-error" className="mt-2 text-xs text-destructive">
            {methodError}
          </p>
        )}
      </fieldset>

      {state.status === "error" && state.message && (
        <FormAlert status="error" message={state.message} />
      )}
      <SubmitButton className="h-12 w-full sm:w-auto sm:px-10">Place order</SubmitButton>
      <p className="text-xs text-muted-foreground">
        Placing an order sends us your request. No payment is taken on this website.
      </p>
    </form>
  );
}
