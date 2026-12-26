import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DbError, unwrap, type DbErrorLike } from "./errors";
import type { FieldDef, Option, SectionDef, Spec } from "./fields.ts";
import { toPakistanInput } from "./format";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The query string as single values; a repeated parameter keeps its first. */
export async function readQuery(searchParams: SearchParams) {
  const raw = await searchParams;
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  ) as Record<string, string | undefined>;
}

/** PostgREST answers "range not satisfiable" for a page past the end of a list. */
export const isPastTheEnd = (error: DbErrorLike | null) => error?.code === "PGRST103";

export function listResult<T>(result: {
  data: T[] | null;
  count: number | null;
  error: DbErrorLike | null;
}) {
  if (result.error) throw new DbError(result.error);
  return { rows: result.data ?? [], total: result.count ?? 0 };
}

export interface Contact {
  id: string;
  email: string;
  full_name: string | null;
  company: string | null;
  phone: string | null;
  blocked: boolean;
  created_at: string;
  last_sign_in_at: string | null;
}

/** Names, emails and phone numbers for a set of accounts. */
export async function contactsById(supabase: SupabaseClient, ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map<string, Contact>();
  const rows = unwrap(await supabase.rpc("admin_contacts", { p_ids: unique })) as Contact[];
  return new Map(rows.map((row) => [row.id, row]));
}

export const contactName = (contact: Contact | undefined) =>
  contact?.full_name || contact?.email || "Unknown account";

export async function loadOptions(
  supabase: SupabaseClient,
  source: NonNullable<FieldDef["source"]>,
  excludeId?: string,
): Promise<Option[]> {
  if (source === "customers") {
    const rows = unwrap(await supabase.rpc("admin_list_customers", { p_limit: 500 })) as {
      id: string;
      email: string;
      full_name: string | null;
    }[];
    return rows.map((row) => ({
      value: row.id,
      label: row.full_name ? `${row.full_name} (${row.email})` : row.email,
    }));
  }
  if (source === "orders") {
    const rows = unwrap(
      await supabase
        .from("orders")
        .select("id, order_number, contact_name")
        .not("user_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(500),
    ) as { id: string; order_number: string; contact_name: string }[];
    return rows.map((row) => ({
      value: row.id,
      label: `${row.order_number} (${row.contact_name})`,
    }));
  }
  const kind = source.split(":")[1]!;
  let query = supabase.from("categories").select("id, name, kind").order("kind").order("name");
  if (kind !== "any") query = query.eq("kind", kind);
  const rows = unwrap(await query) as { id: string; name: string; kind: string }[];
  return rows
    .filter((row) => row.id !== excludeId)
    .map((row) => ({
      value: row.id,
      label: kind === "any" ? `${row.kind}: ${row.name}` : row.name,
    }));
}

/** The form's sections with database-backed choices filled in. */
export async function withOptions(
  supabase: SupabaseClient,
  sections: SectionDef[],
  excludeId?: string,
): Promise<SectionDef[]> {
  return Promise.all(
    sections.map(async (section) => ({
      ...section,
      fields: await Promise.all(
        section.fields.map(async (field) =>
          field.source
            ? { ...field, options: await loadOptions(supabase, field.source, excludeId) }
            : field,
        ),
      ),
    })),
  );
}

/** A stored row (or nothing, for a new record) as the values the form starts with. */
export function formValues(sections: SectionDef[], row: Record<string, unknown> | null) {
  const values: Record<string, string | boolean | Spec[]> = {};
  for (const field of sections.flatMap((section) => section.fields)) {
    const value = row ? row[field.name] : field.initial;
    switch (field.kind) {
      case "checkbox":
        values[field.name] = value === true;
        break;
      case "specs":
        values[field.name] = Array.isArray(value) ? (value as Spec[]) : [];
        break;
      case "lines":
        values[field.name] = Array.isArray(value) ? value.join("\n") : "";
        break;
      case "json":
        values[field.name] =
          value && Object.keys(value as object).length ? JSON.stringify(value, null, 2) : "";
        break;
      case "datetime":
        values[field.name] = toPakistanInput(value as string | null);
        break;
      default:
        values[field.name] = value === null || value === undefined ? "" : String(value);
    }
  }
  return values;
}
