/** Small text rules used by the dashboard. No imports, so unit tests can load this file directly. */

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/, "");
}

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/**
 * A PostgREST `or(...)` filter that finds `term` in any of the columns. What the person typed is
 * treated as plain text: LIKE wildcards are escaped, and the value is quoted so commas and
 * brackets cannot add filters of their own.
 */
export function searchFilter(columns: readonly string[], term: string): string | null {
  const cleaned = term.replace(/\*/g, " ").trim().slice(0, 100);
  if (!cleaned) return null;
  const pattern = `%${cleaned.replace(/[\\%_]/g, "\\$&")}%`;
  const quoted = `"${pattern.replace(/[\\"]/g, "\\$&")}"`;
  return columns.map((column) => `${column}.ilike.${quoted}`).join(",");
}

export function pageNumber(value: unknown): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1;
}

/** Digits for wa.me. A local Pakistani number (03xx...) gets the country code. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const international = phone.trim().startsWith("+");
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!international && digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  // Written without the leading zero: 3001234567.
  else if (!international && digits.length === 10 && digits.startsWith("3")) digits = `92${digits}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

export function whatsappHref(phone: string | null | undefined, message: string): string | null {
  const digits = whatsappNumber(phone);
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}

export function mailtoHref(email: string | null | undefined, subject: string, body: string) {
  if (!email || !/^[^\s@?&]+@[^\s@?&]+$/.test(email)) return null;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
