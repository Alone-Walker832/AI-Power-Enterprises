"use server";

/** Orders, tickets, customers, stock and enquiries. */
import { revalidatePath } from "next/cache";
import { adminAction } from "../guard";
import { dbMessage, unwrap } from "../errors";
import { done, failed, type ActionResult } from "../result";
import { isOrderStatus, isPaymentMethod, NEXT_ORDER_STATUSES } from "../order-status.ts";
import { isUuid } from "../text.ts";
import { refreshCatalog, refreshContent } from "../revalidate";
import { createServiceClient } from "@/lib/supabase/service";
import { formText } from "@/lib/auth/schemas";

const UNKNOWN = "That request was not understood. Reload the page and try again.";
const TICKET_STATUSES = ["open", "in_progress", "waiting_customer", "resolved", "closed"];
const TICKET_PRIORITIES = ["low", "normal", "high", "critical"];
const ENQUIRY_STATUSES = ["new", "in_progress", "closed", "spam"];
const STOCK_REASONS = ["purchase", "sale", "return", "adjustment", "reservation", "release"];
/** About 3000 days: Supabase has no "forever". */
const BAN_FOREVER = "876000h";

const trimmed = (data: FormData, name: string) =>
  formText(data, name).replace(/\r\n/g, "\n").trim();

// ── orders ───────────────────────────────────────────────────────────
export async function changeOrderStatus(
  orderId: string,
  from: string,
  to: string,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if (!isUuid(orderId) || !isOrderStatus(from) || !isOrderStatus(to)) return failed(UNKNOWN);
    if (!NEXT_ORDER_STATUSES[from].includes(to))
      return failed("That status change is not allowed.");
    // Only if the order is still where this screen showed it; the trigger checks the step too.
    const rows = unwrap(
      await supabase
        .from("orders")
        .update({ status: to })
        .eq("id", orderId)
        .eq("status", from)
        .select("id"),
    );
    if (!rows?.length) return failed("This order has changed. Reload the page to see its status.");
    return done("Order status updated.");
  });
}

export async function setAgreedAmount(
  orderId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if (!isUuid(orderId)) return failed(UNKNOWN);
    const raw = trimmed(data, "agreed_amount").replace(/,/g, "");
    if (raw && !/^\d{1,11}(\.\d{1,2})?$/.test(raw)) {
      return failed("Check the amount.", {
        agreed_amount: "Enter a number, for example 250000 or 250000.50.",
      });
    }
    const method = trimmed(data, "payment_method");
    if (method && !isPaymentMethod(method)) return failed(UNKNOWN);
    const rows = unwrap(
      await supabase
        .from("orders")
        .update({ agreed_amount: raw ? raw : null, payment_method: method || null })
        .eq("id", orderId)
        .select("id"),
    );
    if (!rows?.length) return failed("That order no longer exists.");
    return done(raw ? "Saved. The customer can now see the agreed amount." : "Saved.");
  });
}

export async function addPaymentRecord(
  orderId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const method = trimmed(data, "method");
    const reference = trimmed(data, "reference");
    const note = trimmed(data, "note");
    if (!isUuid(orderId) || !isPaymentMethod(method)) return failed("Choose a payment method.");
    if (!reference && !note) return failed("Enter a reference number or a note.");
    if (reference.length > 120 || note.length > 2000) return failed("The text is too long.");
    unwrap(
      await supabase.from("order_payment_records").insert({
        order_id: orderId,
        method,
        reference: reference || null,
        note: note || null,
        verified: data.get("verified") === "on",
      }),
    );
    return done("Payment record added.");
  });
}

export async function addOrderNote(
  orderId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const body = trimmed(data, "body");
    if (!isUuid(orderId)) return failed(UNKNOWN);
    if (!body || body.length > 4000) return failed("Write a note of up to 4000 characters.");
    unwrap(await supabase.from("order_internal_notes").insert({ order_id: orderId, body }));
    return done("Internal note added.");
  });
}

/** Marks the signed-in administrator's own notices as read. */
export async function markUpdatesRead(): Promise<void> {
  await adminAction(async ({ supabase, user }) => {
    unwrap(
      await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .is("read_at", null),
    );
    revalidatePath("/admin", "layout");
    return done("Marked as read.");
  });
}

// ── tickets ──────────────────────────────────────────────────────────
export async function replyToTicket(
  ticketId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase, user }) => {
    const body = trimmed(data, "body");
    if (!isUuid(ticketId)) return failed(UNKNOWN);
    if (!body || body.length > 5000) return failed("Write a reply of up to 5000 characters.");
    const internal = data.get("internal") === "on";
    unwrap(
      await supabase
        .from("ticket_replies")
        .insert({ ticket_id: ticketId, author_id: user.id, body, is_internal: internal }),
    );
    if (!internal && data.get("waiting") === "on") {
      unwrap(
        await supabase
          .from("support_tickets")
          .update({ status: "waiting_customer" })
          .eq("id", ticketId),
      );
    }
    return done(internal ? "Internal note added." : "Reply added.");
  });
}

export async function updateTicket(
  ticketId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const status = trimmed(data, "status");
    const priority = trimmed(data, "priority");
    if (
      !isUuid(ticketId) ||
      !TICKET_STATUSES.includes(status) ||
      !TICKET_PRIORITIES.includes(priority)
    ) {
      return failed(UNKNOWN);
    }
    const rows = unwrap(
      await supabase
        .from("support_tickets")
        .update({ status, priority })
        .eq("id", ticketId)
        .select("id"),
    );
    if (!rows?.length) return failed("That ticket no longer exists.");
    return done("Ticket updated.");
  });
}

// ── customers ────────────────────────────────────────────────────────
/**
 * Blocking has two locks: profiles.blocked (row level security stops the current access token at
 * once) and a Supabase Auth ban (no sign-in, no session refresh). The order of the two steps is
 * chosen so that a failure in between leaves the account closed, never half open.
 */
export async function setCustomerBlocked(
  userId: string,
  blocked: boolean,
  _: ActionResult,
  data?: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase, user }) => {
    if (!isUuid(userId) || typeof blocked !== "boolean" || userId === user.id)
      return failed(UNKNOWN);
    const service = createServiceClient();
    if (!service) return failed("SUPABASE_SERVICE_ROLE_KEY is not set on the server.");

    const flag = async () => {
      const reason = data ? trimmed(data, "reason").slice(0, 500) : "";
      unwrap(
        await supabase.rpc("admin_set_customer_blocked", {
          p_user: userId,
          p_blocked: blocked,
          p_reason: reason || null,
        }),
      );
    };
    // Never touch an administrator's sign-in.
    const role = unwrap(
      await supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
    );
    if (role?.role === "admin") return failed("An administrator account cannot be blocked.");
    const ban = async () => {
      const { error } = await service.auth.admin.updateUserById(userId, {
        ban_duration: blocked ? BAN_FOREVER : "none",
      });
      if (error) console.error("[admin] ban not changed:", error.code ?? error.status);
      return !error;
    };

    if (blocked) {
      await flag();
      return (await ban())
        ? done("Account blocked. They cannot sign in or read their data.")
        : failed(
            "Their data is now closed to them, but sign-in was not disabled. Press Block again.",
          );
    }
    if (!(await ban())) return failed("Sign-in could not be re-enabled. Please try again.");
    await flag();
    return done("Account unblocked.");
  });
}

// ── stock ────────────────────────────────────────────────────────────
export async function adjustStock(
  type: "product" | "server",
  itemId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    if ((type !== "product" && type !== "server") || !isUuid(itemId)) return failed(UNKNOWN);
    const mode = trimmed(data, "mode");
    const amount = trimmed(data, "amount");
    const note = trimmed(data, "note");
    const reason = trimmed(data, "reason");
    if (!note || note.length > 500) return failed("Add a short note saying why.");

    if (mode === "set") {
      if (!/^\d{1,6}$/.test(amount)) return failed("Enter the counted quantity (0 or more).");
      unwrap(
        await supabase.rpc("admin_set_stock", {
          p_type: type,
          p_id: itemId,
          p_target: Number(amount),
          p_note: note,
        }),
      );
    } else {
      if (!/^-?\d{1,6}$/.test(amount) || Number(amount) === 0) {
        return failed("Enter how many to add (5) or remove (-5).");
      }
      if (!STOCK_REASONS.includes(reason)) return failed("Choose a reason.");
      const { error } = await supabase.from("stock_movements").insert({
        [type === "product" ? "product_id" : "server_id"]: itemId,
        delta: Number(amount),
        reason,
        note,
      });
      if (error) return failed(dbMessage(error));
    }
    if (type === "server") refreshCatalog();
    else refreshContent();
    return done("Stock updated.");
  });
}

// ── enquiries ────────────────────────────────────────────────────────
export async function updateEnquiry(
  enquiryId: string,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const status = trimmed(data, "status");
    const note = trimmed(data, "admin_note");
    if (!isUuid(enquiryId) || !ENQUIRY_STATUSES.includes(status)) return failed(UNKNOWN);
    if (note.length > 4000) return failed("The note is too long.");
    const rows = unwrap(
      await supabase
        .from("contact_requests")
        .update({ status, admin_note: note || null })
        .eq("id", enquiryId)
        .select("id"),
    );
    if (!rows?.length) return failed("That enquiry no longer exists.");
    return done("Enquiry updated.");
  });
}
