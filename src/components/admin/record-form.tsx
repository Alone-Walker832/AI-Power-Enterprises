"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import {
  ActionForm,
  FieldError,
  SubmitButton,
  useFormResult,
} from "@/components/admin/action-form";
import { inputClass, textareaClass as areaClass } from "@/components/admin/input-class";
import { Button } from "@/components/ui/button";
import type { FieldDef, SectionDef, Spec } from "@/lib/admin/fields";
import type { ActionResult } from "@/lib/admin/result";
import { slugify } from "@/lib/admin/text";
import { cn } from "@/lib/utils";

export type InitialValues = Record<string, string | boolean | Spec[]>;

function SpecsInput({ name, initial }: { name: string; initial: Spec[] }) {
  const [rows, setRows] = useState(() => initial.map((spec, key) => ({ ...spec, key })));
  const [next, setNext] = useState(initial.length);
  const update = (key: number, change: Partial<Spec>) =>
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...change } : row)));

  return (
    <div className="space-y-2">
      <input
        type="hidden"
        name={name}
        value={JSON.stringify(rows.map(({ label, value }) => ({ label, value })))}
      />
      {rows.map((row, index) => (
        <div key={row.key} className="flex flex-col gap-2 sm:flex-row">
          <input
            aria-label={`Specification ${index + 1} name`}
            placeholder="Name, for example Networking"
            value={row.label}
            maxLength={80}
            onChange={(event) => update(row.key, { label: event.target.value })}
            className={cn(inputClass, "sm:w-1/3")}
          />
          <input
            aria-label={`Specification ${index + 1} value`}
            placeholder="Value"
            value={row.value}
            maxLength={500}
            onChange={(event) => update(row.key, { value: event.target.value })}
            className={inputClass}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 shrink-0 self-end rounded-xl"
            aria-label={`Remove specification ${index + 1}`}
            onClick={() => setRows((all) => all.filter((other) => other.key !== row.key))}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-xl"
        onClick={() => {
          setRows((all) => [...all, { label: "", value: "", key: next }]);
          setNext(next + 1);
        }}
      >
        <Plus aria-hidden="true" /> Add specification
      </Button>
    </div>
  );
}

function FieldInput({
  field,
  initial,
  onText,
  value,
}: {
  field: FieldDef;
  initial: string | boolean | Spec[] | undefined;
  onText?: (text: string) => void;
  /** Set when the form controls this input (the slug). */
  value?: string;
}) {
  const id = useId();
  const error = useFormResult().state.errors?.[field.name];
  const described = [error ? `${id}-error` : "", field.help ? `${id}-help` : ""]
    .filter(Boolean)
    .join(" ");
  const shared = {
    id,
    name: field.name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": described || undefined,
  } as const;
  const invalid = error ? "border-destructive" : "";
  const text = typeof initial === "string" ? initial : "";

  if (field.kind === "checkbox") {
    return (
      <label className="flex items-center gap-2.5 self-end py-2 text-sm font-medium">
        <input
          type="checkbox"
          name={field.name}
          defaultChecked={initial === true}
          className="size-5 accent-primary"
        />
        {field.label}
      </label>
    );
  }

  let control;
  if (field.kind === "specs") {
    control = <SpecsInput name={field.name} initial={Array.isArray(initial) ? initial : []} />;
  } else if (field.kind === "select") {
    control = (
      <select {...shared} defaultValue={text} className={cn(inputClass, invalid)}>
        {!(field.required && field.initial) && <option value="">— None —</option>}
        {(field.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  } else if (field.kind === "textarea" || field.kind === "lines" || field.kind === "json") {
    control = (
      <textarea
        {...shared}
        rows={field.rows ?? 4}
        defaultValue={text}
        placeholder={field.placeholder}
        className={cn(areaClass, invalid, field.kind === "json" && "font-mono")}
      />
    );
  } else {
    const type =
      field.kind === "integer"
        ? "number"
        : field.kind === "date"
          ? "date"
          : field.kind === "datetime"
            ? "datetime-local"
            : "text";
    control = (
      <input
        {...shared}
        type={type}
        {...(value === undefined ? { defaultValue: text } : { value })}
        onChange={onText ? (event) => onText(event.target.value) : undefined}
        placeholder={field.placeholder}
        inputMode={
          field.kind === "integer" ? "numeric" : field.kind === "decimal" ? "decimal" : undefined
        }
        autoComplete="off"
        className={cn(inputClass, invalid)}
      />
    );
  }

  return (
    <div className={cn(field.wide && "sm:col-span-2")}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {field.label}
        {field.required && <span className="text-destructive"> *</span>}
      </label>
      {control}
      <FieldError name={field.name} id={`${id}-error`} />
      {field.help && (
        <p id={`${id}-help`} className="mt-1 text-xs text-muted-foreground">
          {field.help}
        </p>
      )}
    </div>
  );
}

export function RecordForm({
  action,
  sections,
  initial,
  version,
  submitLabel,
}: {
  action: (state: ActionResult, data: FormData) => Promise<ActionResult>;
  sections: SectionDef[];
  initial: InitialValues;
  /** updated_at of the row being edited: a save is refused if it has changed since. */
  version?: string | undefined;
  submitLabel: string;
}) {
  const slugField = sections.flatMap((s) => s.fields).find((field) => field.kind === "slug");
  const source = slugField?.slugFrom;
  const [slug, setSlug] = useState(String(initial[slugField?.name ?? ""] ?? ""));
  // A new record's address follows its name until the address is typed by hand.
  const [follow, setFollow] = useState(!slug);

  return (
    <ActionForm action={action} className="space-y-5">
      {/* Controlled, so it moves forward after each save. */}
      {version && <input type="hidden" name="_version" value={version} readOnly />}
      {sections.map((section) => (
        <fieldset
          key={section.title}
          className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-5"
        >
          <legend className="sr-only">{section.title}</legend>
          <p aria-hidden="true" className="mb-4 font-display text-base font-bold">
            {section.title}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {section.fields.map((field) => (
              <FieldInput
                key={field.name}
                field={field}
                initial={initial[field.name]}
                {...(field === slugField && {
                  value: slug,
                  onText: (text: string) => {
                    setSlug(text);
                    setFollow(!text);
                  },
                })}
                {...(field.name === source && {
                  onText: (text: string) => follow && setSlug(slugify(text)),
                })}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-0 z-20 -mx-1 flex justify-end rounded-2xl border border-border/70 bg-background/95 p-3 backdrop-blur">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}
