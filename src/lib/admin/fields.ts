/**
 * One description of a form field drives both the form on screen and the server's validation,
 * so the two cannot disagree. No imports except text rules: unit tests load this directly.
 */
import { SLUG_PATTERN, isUuid, slugify } from "./text.ts";

export interface Option {
  value: string;
  label: string;
}

export type FieldKind =
  | "text"
  | "textarea"
  | "slug"
  | "integer"
  | "decimal"
  | "checkbox"
  | "select"
  | "lines"
  | "specs"
  | "json"
  | "datetime"
  | "date"
  | "url"
  | "path";

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  /** Longest text, or most lines. */
  max?: number;
  min?: number;
  maxValue?: number;
  /** Fixed choices of a select. */
  options?: Option[];
  /** Choices read from the database when the form is shown; the value is a row id. */
  source?:
    | "categories:product"
    | "categories:server"
    | "categories:service"
    | "categories:blog"
    | "categories:any"
    | "customers"
    | "orders";
  help?: string;
  placeholder?: string;
  wide?: boolean;
  rows?: number;
  /** What an empty field is stored as. Null unless the column forbids it. */
  blank?: null | "" | 0;
  slugFrom?: string;
  /** Stored in capitals, for codes. */
  upper?: boolean;
  /** Value in a new record. */
  initial?: string | boolean;
}

export interface SectionDef {
  title: string;
  description?: string;
  fields: FieldDef[];
}

export interface Spec {
  label: string;
  value: string;
}

export interface Parsed {
  values: Record<string, unknown>;
  errors: Record<string, string>;
}

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.replace(/\r\n/g, "\n") : "";
};

const DEFAULT_MAX = 300;

function parseSpecs(raw: string): Spec[] | string {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    return "The specification rows could not be read.";
  }
  if (!Array.isArray(rows)) return "The specification rows could not be read.";
  const specs: Spec[] = [];
  for (const row of rows) {
    const label = String((row as Spec | null)?.label ?? "").trim();
    const value = String((row as Spec | null)?.value ?? "").trim();
    if (!label && !value) continue;
    if (!label || !value) return "Each specification needs both a name and a value.";
    if (label.length > 80 || value.length > 500) return "A specification row is too long.";
    specs.push({ label, value });
  }
  return specs.length > 60 ? "Use at most 60 specification rows." : specs;
}

export function parseFields(fields: readonly FieldDef[], data: FormData): Parsed {
  const values: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const { name, kind } = field;
    const fail = (message: string) => {
      errors[name] = message;
    };
    if (kind === "checkbox") {
      values[name] = data.get(name) === "on";
      continue;
    }

    const raw = text(data, name).trim();
    const blank = () => {
      if (field.required) fail(`${field.label} is required.`);
      values[name] = field.blank === undefined ? null : field.blank;
    };

    if (kind === "specs") {
      const specs = parseSpecs(raw);
      if (typeof specs === "string") fail(specs);
      else values[name] = specs;
      continue;
    }
    if (kind === "lines") {
      const lines = raw
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      if (field.required && !lines.length) fail(`${field.label} is required.`);
      if (lines.length > (field.max ?? 50)) fail(`Use at most ${field.max ?? 50} lines.`);
      else if (lines.some((line) => line.length > 300))
        fail("A line is longer than 300 characters.");
      values[name] = lines;
      continue;
    }
    if (kind === "slug") {
      const source = raw || (field.slugFrom ? text(data, field.slugFrom) : "");
      const slug = SLUG_PATTERN.test(source) ? source.slice(0, 100) : slugify(source);
      if (!slug) fail(`${field.label} is required: use letters a-z, numbers and hyphens.`);
      values[name] = slug;
      continue;
    }
    if (!raw) {
      blank();
      continue;
    }

    switch (kind) {
      case "integer": {
        const number = Number(raw);
        const min = field.min ?? 0;
        const max = field.maxValue ?? 1_000_000;
        if (!/^-?\d+$/.test(raw) || number < min || number > max) {
          fail(`Enter a whole number from ${min} to ${max}.`);
        } else values[name] = number;
        break;
      }
      case "decimal": {
        const number = Number(raw);
        const max = field.maxValue ?? 1_000_000_000;
        if (!/^\d+(\.\d{1,2})?$/.test(raw) || number <= 0 || number > max) {
          fail("Enter a number above zero, for example 10 or 2500.50.");
        } else values[name] = number;
        break;
      }
      case "select": {
        const known = field.options ? field.options.some((o) => o.value === raw) : isUuid(raw);
        if (!known) fail(`Choose ${field.label.toLowerCase()} from the list.`);
        else values[name] = raw;
        break;
      }
      case "date": {
        const valid =
          /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
          !Number.isNaN(Date.parse(raw)) &&
          new Date(raw).toISOString().startsWith(raw);
        if (!valid) fail("Enter a valid date.");
        else values[name] = raw;
        break;
      }
      case "datetime": {
        const date = new Date(`${raw}:00+05:00`);
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) || Number.isNaN(date.getTime())) {
          fail("Enter a valid date and time.");
        } else values[name] = date.toISOString();
        break;
      }
      case "json": {
        try {
          const json: unknown = JSON.parse(raw);
          if (!json || typeof json !== "object" || Array.isArray(json)) throw new Error("shape");
          if (raw.length > 20_000) fail("The data is too long.");
          values[name] = json;
        } catch {
          fail('Enter a JSON object, for example {"button": "Learn more"}.');
        }
        break;
      }
      case "url": {
        if (!/^https:\/\/[^\s]+$/.test(raw) || raw.length > 300) {
          fail("Enter a full address starting with https://");
        } else values[name] = raw;
        break;
      }
      case "path": {
        if (!/^\/(?!\/)[^\s\\]*$/.test(raw) || raw.length > 200) {
          fail("Enter a page of this site, starting with /");
        } else values[name] = raw;
        break;
      }
      default: {
        const max = field.max ?? DEFAULT_MAX;
        if (raw.length > max) fail(`Use at most ${max} characters.`);
        else if (field.min && raw.length < field.min) fail(`Use at least ${field.min} characters.`);
        else values[name] = field.upper ? raw.toUpperCase() : raw;
      }
    }
  }
  return { values, errors };
}
