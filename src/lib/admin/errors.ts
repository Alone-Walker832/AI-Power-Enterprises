/** Turns a database or storage error into a sentence an administrator can act on. */

export interface DbErrorLike {
  code?: string | undefined;
  message?: string | undefined;
}

export class DbError extends Error {
  readonly code: string | undefined;
  constructor(error: DbErrorLike) {
    super(error.message ?? "database error");
    this.code = error.code;
  }
}

/** Unwraps a Supabase result, throwing on error so an action stops at the first failure. */
export function unwrap<T>(result: { data: T; error: DbErrorLike | null }): T {
  if (result.error) throw new DbError(result.error);
  return result.data;
}

const DUPLICATES: Record<string, string> = {
  products_slug_key: "Another product already uses that address (slug).",
  products_sku_key: "Another product already uses that SKU.",
  servers_slug_key: "Another server already uses that address (slug).",
  services_slug_key: "Another service already uses that address (slug).",
  blog_posts_slug_key: "Another post already uses that address (slug).",
  categories_kind_slug_key: "Another category of this type already uses that slug.",
  partners_name_key: "A partner with that name already exists.",
  clients_name_category_key: "That client is already listed in this group.",
  faqs_page_slug_question_key: "That question is already listed for this page.",
  page_sections_page_id_key_key: "A section with that key already exists.",
  invoices_one_per_order_idx: "This order already has an open invoice.",
};

export const NOT_UP_TO_DATE =
  "The database is not up to date. Run supabase/master.sql in the Supabase SQL Editor, then try again.";

const OUTDATED_CODES = new Set(["42P01", "42703", "42883", "PGRST202", "PGRST204", "PGRST205"]);

const sentence = (message: string) =>
  `${message.charAt(0).toUpperCase()}${message.slice(1)}${message.endsWith(".") ? "" : "."}`;

export function dbMessage(error: unknown): string {
  const { code, message = "" } = (error ?? {}) as DbErrorLike;
  if (code && OUTDATED_CODES.has(code)) return NOT_UP_TO_DATE;
  switch (code) {
    case "23505": {
      const name = Object.keys(DUPLICATES).find((key) => message.includes(key));
      return name ? DUPLICATES[name]! : "That value is already used.";
    }
    case "23514":
      if (/stock_check/.test(message)) return "Stock cannot go below zero.";
      if (/licenses_dates_check/.test(message)) {
        return "The start date cannot be after the expiry date.";
      }
      // Messages raised by our own triggers are written for people; constraint names are not.
      return message.includes("violates") ? "One of the values is not allowed." : sentence(message);
    case "23503":
      return message.includes("violates")
        ? "Something else still depends on this, so it cannot be removed."
        : sentence(message);
    case "23502":
      return "A required value is missing.";
    case "22P02":
    case "22003":
    case "22007":
      return "One of the values is not in the expected form.";
    case "42501":
      return "Permission was refused. Sign in again with your authenticator code.";
    case "P0002":
      return "That record no longer exists.";
    default:
      return "Something went wrong. Please try again.";
  }
}
