"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { createTicket, replyToOwnTicket } from "@/app/dashboard/actions";
import { Field, FormAlert, SubmitButton } from "@/components/auth/form-parts";
import { IDLE } from "@/lib/auth/form-state";
import { PRIORITY_LABELS, TICKET_PRIORITIES } from "@/lib/dashboard/shared";

const CONTROL =
  "mt-1.5 w-full rounded-xl border border-input bg-background px-3 text-sm aria-invalid:border-destructive";

function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs text-destructive">
      {message}
    </p>
  );
}

export type Choice = { value: string; label: string };

export function NewTicketForm({
  orders,
  licenses,
  order,
  license,
}: {
  orders: Choice[];
  licenses: Choice[];
  /** Chosen already, when the page was opened from an order or a license. */
  order: string;
  license: string;
}) {
  const [state, action] = useActionState(createTicket, IDLE);
  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;
  const errors = state.errors ?? {};

  const select = (name: string, label: string, choices: Choice[], selected: string) => (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <select
        key={value(name, selected)}
        id={name}
        name={name}
        defaultValue={value(name, selected)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className={`${CONTROL} h-11`}
      >
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
      <FieldError id={`${name}-error`} message={errors[name]} />
    </div>
  );

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <Field
          label="Subject"
          name="subject"
          required
          maxLength={200}
          defaultValue={value("subject")}
          error={errors["subject"]}
        />
      </div>
      {select(
        "priority",
        "Priority",
        TICKET_PRIORITIES.map((priority) => ({
          value: priority,
          label: PRIORITY_LABELS[priority],
        })),
        "normal",
      )}
      {select(
        "order",
        "About an order (optional)",
        [{ value: "", label: "None" }, ...orders],
        order,
      )}
      {licenses.length > 0 && (
        <div className="sm:col-span-2">
          {select(
            "license",
            "About a license (optional)",
            [{ value: "", label: "None" }, ...licenses],
            license,
          )}
        </div>
      )}
      <div className="sm:col-span-2">
        <label htmlFor="description" className="text-sm font-medium">
          What is the problem?
        </label>
        <textarea
          key={value("description")}
          id="description"
          name="description"
          rows={7}
          required
          maxLength={5000}
          defaultValue={value("description")}
          aria-invalid={Boolean(errors["description"])}
          aria-describedby={errors["description"] ? "description-error" : undefined}
          className={`${CONTROL} py-2`}
        />
        <FieldError id="description-error" message={errors["description"]} />
      </div>
      <div className="space-y-3 sm:col-span-2">
        {state.status === "error" && <FormAlert status="error" message={state.message} />}
        <SubmitButton className="w-full sm:w-auto sm:px-10">Open ticket</SubmitButton>
      </div>
    </form>
  );
}

export function ReplyForm({ ticketNumber }: { ticketNumber: string }) {
  const [state, action] = useActionState(replyToOwnTicket.bind(null, ticketNumber), IDLE);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") {
      toast.success(state.message);
      form.current?.reset();
    }
  }, [state]);
  const error = state.errors?.["body"];

  return (
    <form ref={form} action={action} className="space-y-3" noValidate>
      <div>
        <label htmlFor="body" className="text-sm font-medium">
          Your reply
        </label>
        <textarea
          key={state.values?.["body"] ?? ""}
          id="body"
          name="body"
          rows={4}
          required
          maxLength={5000}
          defaultValue={state.values?.["body"] ?? ""}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "body-error" : undefined}
          className={`${CONTROL} py-2`}
        />
        <FieldError id="body-error" message={error} />
      </div>
      {state.status === "error" && <FormAlert status="error" message={state.message} />}
      <SubmitButton className="w-full sm:w-auto sm:px-10">Send reply</SubmitButton>
    </form>
  );
}
