/**
 * Dates and amounts as the dashboard shows them. Everything is in Pakistan time, whatever
 * region the server runs in. Pakistan has no daylight saving, so the offset is fixed.
 */
const ZONE = "Asia/Karachi";
const OFFSET = "+05:00";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const isoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const formatDateTime = (value: string | null | undefined) =>
  value ? dateTime.format(new Date(value)) : "—";

/** For a `date` column (YYYY-MM-DD), which has no time zone. */
export const formatDate = (value: string | null | undefined) =>
  value ? dateOnly.format(new Date(`${value}T00:00:00Z`)) : "—";

export const today = () => isoDay.format(new Date());

export function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Value for a datetime-local input. */
export function toPakistanInput(value: string | null | undefined) {
  if (!value) return "";
  return new Date(new Date(value).getTime() + 5 * 3600_000).toISOString().slice(0, 16);
}

export function fromPakistanInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00${OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export const isDay = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

/** The instant a Pakistan day begins, for filtering timestamps. */
export const dayStart = (day: string) => `${day}T00:00:00${OFFSET}`;

export const formatAmount = (value: number | string | null | undefined, currency = "PKR") =>
  value === null || value === undefined
    ? "Not set"
    : `${currency} ${Number(value).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;

export const label = (value: string) =>
  value.replace(/_/g, " ").replace(/^\w/, (first) => first.toUpperCase());

export type LicenseState = "active" | "expiring" | "expired" | "revoked";

/** What a license is today, from its dates. Only "revoked" is taken from the stored status. */
export function licenseState(status: string, expiresOn: string | null, on = today()): LicenseState {
  if (status === "revoked") return "revoked";
  if (!expiresOn) return "active";
  if (expiresOn < on) return "expired";
  return expiresOn <= addDays(on, 7) ? "expiring" : "active";
}
