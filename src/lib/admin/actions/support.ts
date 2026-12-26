"use server";

/**
 * Invoices, licenses, tickets about an order and expiry reminders. The database applies the rules
 * (who an invoice belongs to, its amount, the allowed steps) and records every change.
 */
import { adminAction } from "../guard";
import { unwrap } from "../errors";
import { done, failed, type ActionResult } from "../result";
import { isDay } from "../format.ts";
import { isPaymentMethod } from "../order-status.ts";
import { isUuid } from "../text.ts";
import { formText } from "@/lib/auth/schemas";
import { ticketSchema } from "@/lib/dashboard/schema";

const UNKNOWN = "That request was not understood. Reload the page and try again.";
const STALE = "This invoice has changed. Reload the page to see its status.";

const trimmed = (data: FormData, name: string) =>
  formText(data, name).replace(/\r\n/g, "\n").trim();

/** The end of that day in Pakistan, or null when no date was given. */
const dueAt = (day: string) => (day ? `${day}T23:59:00+05:00` : null);

// ── invoices ─────────────────────────────────────────────────────────
export async function createInvoice(
  orderId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const method = trimmed(data, "payment_method");
    const due = trimmed(data, "due_date");
    if (!isUuid(orderId) || (method && !isPaymentMethod(method))) return failed(UNKNOWN);
    if (due && !isDay(due)) return failed("Enter a valid due date.");
    const order = unwrap(
      await supabase.from("orders").select("user_id").eq("id", orderId).maybeSingle(),
    );
    if (!order?.user_id) {
      return failed("This order has no customer account, so it cannot be invoiced here.");
    }
    const issue = data.get("issue") === "on";
    // Customer, amount and currency are copied from the order by the database.
    unwrap(
      await supabase.from("invoices").insert({
        order_id: orderId,
        status: issue ? "issued" : "draft",
        payment_method: method || null,
        due_at: dueAt(due),
      }),
    );
    return done(issue ? "Invoice issued. The customer can now see it." : "Draft invoice created.");
  });
}

export async function setInvoiceStatus(
  invoiceId: string,
  from: "draft" | "issued" | "paid",
  to: "issued" | "void",
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if (!isUuid(invoiceId) || !["draft", "issued", "paid"].includes(from)) return failed(UNKNOWN);
    if (to !== "issued" && to !== "void") return failed(UNKNOWN);
    const rows = unwrap(
      await supabase
        .from("invoices")
        .update({ status: to })
        .eq("id", invoiceId)
        .eq("status", from)
        .select("id"),
    );
    if (!rows?.length) return failed(STALE);
    return done(to === "issued" ? "Invoice issued." : "Invoice voided.");
  });
}

export async function markInvoicePaid(
  invoiceId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const method = trimmed(data, "payment_method");
    const reference = trimmed(data, "payment_reference");
    if (!isUuid(invoiceId) || !isPaymentMethod(method)) return failed("Choose a payment method.");
    if (reference.length > 120) return failed("The reference is too long.");
    const rows = unwrap(
      await supabase
        .from("invoices")
        .update({
          status: "paid",
          payment_method: method,
          payment_reference: reference || null,
        })
        .eq("id", invoiceId)
        .eq("status", "issued")
        .select("id"),
    );
    if (!rows?.length) return failed(STALE);
    return done("Invoice marked as paid.");
  });
}

/** Due date and payment method, while the invoice is still open. */
export async function updateInvoice(
  invoiceId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const method = trimmed(data, "payment_method");
    const due = trimmed(data, "due_date");
    if (!isUuid(invoiceId) || (method && !isPaymentMethod(method))) return failed(UNKNOWN);
    if (due && !isDay(due)) return failed("Enter a valid due date.");
    const rows = unwrap(
      await supabase
        .from("invoices")
        .update({ payment_method: method || null, due_at: dueAt(due) })
        .eq("id", invoiceId)
        .in("status", ["draft", "issued"])
        .select("id"),
    );
    if (!rows?.length) return failed(STALE);
    return done("Invoice saved.");
  });
}

// ── licenses from an order ───────────────────────────────────────────
export async function createLicense(
  orderId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if (!isUuid(orderId)) return failed(UNKNOWN);
    const product = trimmed(data, "product_name");
    const vendor = trimmed(data, "vendor");
    const keyHint = trimmed(data, "key_hint");
    const seats = trimmed(data, "seats");
    const starts = trimmed(data, "starts_on");
    const expires = trimmed(data, "expires_on");
    if (!product || product.length > 200) return failed("Enter the product or agreement name.");
    if (vendor.length > 120) return failed("The vendor name is too long.");
    if (keyHint.length > 12) {
      return failed("Enter only the last few characters of the key, never the whole key.");
    }
    if (seats && !/^[1-9]\d{0,5}$/.test(seats)) return failed("Seats must be a whole number.");
    if (starts && !isDay(starts)) return failed("Enter a valid start date.");
    if (!isDay(expires)) return failed("An expiry date is required.");
    if (starts && starts > expires) return failed("The start date is after the expiry date.");

    const [order, services] = await Promise.all([
      supabase.from("orders").select("user_id").eq("id", orderId).maybeSingle(),
      supabase
        .from("order_items")
        .select("id", { count: "exact", head: true })
        .eq("order_id", orderId)
        .eq("item_type", "service"),
    ]);
    const userId = unwrap(order)?.user_id;
    if (!userId) return failed("This order has no customer account.");
    if (!services.count) return failed("This order has no service items.");

    unwrap(
      await supabase.from("licenses").insert({
        user_id: userId,
        order_id: orderId,
        product_name: product,
        vendor: vendor || null,
        key_hint: keyHint || null,
        seats: seats ? Number(seats) : null,
        starts_on: starts || null,
        expires_on: expires,
      }),
    );
    return done("License created. The customer can see it now.");
  });
}

// ── tickets about an order ───────────────────────────────────────────
export async function createOrderTicket(
  orderId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if (!isUuid(orderId)) return failed(UNKNOWN);
    const parsed = ticketSchema.safeParse({
      subject: trimmed(data, "subject"),
      priority: trimmed(data, "priority"),
      description: trimmed(data, "description"),
    });
    if (!parsed.success) return failed(parsed.error.issues[0]!.message);
    const order = unwrap(
      await supabase.from("orders").select("user_id").eq("id", orderId).maybeSingle(),
    );
    if (!order?.user_id) return failed("This order has no customer account.");
    unwrap(
      await supabase
        .from("support_tickets")
        .insert({ ...parsed.data, user_id: order.user_id, order_id: orderId }),
    );
    return done("Ticket opened. The customer has been told.");
  });
}

// ── expiry reminders ─────────────────────────────────────────────────
/** In-app notices only; no email or message is sent. Null means every license due in 7 days. */
export async function sendExpiryReminders(licenseId: string | null): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if (licenseId !== null && !isUuid(licenseId)) return failed(UNKNOWN);
    const sent = Number(
      unwrap(
        await supabase.rpc(
          "admin_send_expiry_reminders",
          licenseId ? { p_license: licenseId } : {},
        ),
      ),
    );
    if (!sent) {
      return done("Nothing to send: no license is due, or it was reminded in the last 24 hours.");
    }
    return done(`${sent} in-app ${sent === 1 ? "reminder" : "reminders"} sent.`);
  });
}
