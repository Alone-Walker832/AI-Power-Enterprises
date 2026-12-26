/** Rules and wording of the customer's account. No server imports: tests load this. */
import type { OrderStatus, PaymentMethod } from "../admin/order-status.ts";
import { addDays, licenseState, today, type LicenseState } from "../admin/format.ts";

export const TICKET_NUMBER = /^TKT-\d{6,}$/;
export const INVOICE_NUMBER = /^INV-\d{4}-\d{5,}$/;

export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "waiting_customer",
  "resolved",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["low", "normal", "high", "critical"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  waiting_customer: "Waiting for you",
  resolved: "Resolved",
  closed: "Closed",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  critical: "Critical",
};

export type InvoiceStatus = "draft" | "issued" | "paid" | "void";

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  issued: "Awaiting payment",
  paid: "Paid",
  void: "Cancelled",
};

/** Whole days from one calendar day to another. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** What a license card says about its end date. */
export function expiryText(state: LicenseState, expiresOn: string | null, on = today()): string {
  if (state === "revoked") return "Revoked";
  if (!expiresOn) return "No end date";
  const days = daysBetween(on, expiresOn);
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  if (days > 1) return `Expires in ${days} days`;
  return days === -1 ? "Expired yesterday" : `Expired ${-days} days ago`;
}

type Licensed = { status: string; expires_on: string | null };

/** Licenses in use today, and the one of them that ends first. */
export function licenseSummary<T extends Licensed>(licenses: readonly T[], on = today()) {
  const active = licenses.filter((license) => {
    const state = licenseState(license.status, license.expires_on, on);
    return state === "active" || state === "expiring";
  });
  const nearest = active
    .filter((license) => license.expires_on)
    .sort((a, b) => a.expires_on!.localeCompare(b.expires_on!))[0];
  return {
    active: active.length,
    nearest: nearest ?? null,
    nearestIsSoon: Boolean(nearest) && nearest!.expires_on! <= addDays(on, 7),
  };
}

type Spendable = {
  status: OrderStatus;
  payment_method: PaymentMethod | null;
  agreed_amount: number | string | null;
  currency: string;
};

/**
 * What the customer has actually paid, one total per currency. An agreed amount counts only once
 * its payment was verified: that is the case for paid and completed orders, and for orders in
 * processing unless they are cash on delivery. An empty result means there is nothing to show.
 */
export function totalSpent(orders: readonly Spendable[]) {
  const totals = new Map<string, number>();
  for (const order of orders) {
    const paid =
      order.status === "paid" ||
      order.status === "completed" ||
      (order.status === "processing" && order.payment_method !== "cash_on_delivery");
    if (!paid || order.agreed_amount === null) continue;
    totals.set(order.currency, (totals.get(order.currency) ?? 0) + Number(order.agreed_amount));
  }
  return [...totals].map(([currency, amount]) => ({ currency, amount }));
}

/** A sentence for a refused ticket or reply. */
export function supportError(message: string): string {
  if (message.includes("too_many_tickets")) {
    return "You have opened several tickets in the last hour. Please try again later, or reply on an open ticket.";
  }
  if (message.includes("too_many_replies")) {
    return "That is a lot of replies in a short time. Please wait a few minutes and try again.";
  }
  if (message.includes("cannot be linked")) return "Choose one of your own orders or licenses.";
  return "That did not work. Please try again.";
}

/** A notice may only send its reader to a page of the account. */
export const accountLink = (link: string | null | undefined) =>
  link && /^\/dashboard(\/[A-Za-z0-9\-_/]*)?$/.test(link) ? link : null;

/** The words for WhatsApp or email when the team contacts a customer about a license. */
export function renewalMessage(
  name: string,
  product: string,
  state: LicenseState,
  expires: string | null,
) {
  const when = expires ? ` ${state === "expired" ? "expired" : "expires"} on ${expires}` : "";
  return `Assalam o Alaikum ${name}, your ${product}${when}. Shall we arrange the renewal? — AI Power Enterprises`;
}

/** The dashboard page an in-app notice is about, under the console's own address. */
export function noticeTarget(notice: {
  order_id: string | null;
  ticket_id: string | null;
  license_id: string | null;
}) {
  if (notice.ticket_id) return `tickets/${notice.ticket_id}`;
  if (notice.license_id) return `licenses/${notice.license_id}`;
  return notice.order_id ? `orders/${notice.order_id}` : null;
}
