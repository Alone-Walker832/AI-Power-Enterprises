import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  INVOICE_NUMBER,
  TICKET_NUMBER,
  type InvoiceStatus,
  type TicketPriority,
  type TicketStatus,
} from "./shared";

/**
 * The signed-in customer's licenses, invoices, tickets and notices. Row level security already
 * limits every read; the user id and the public-only rules are filtered here as well, so an
 * administrator browsing their own account sees only their own records and no internal notes.
 */

export type License = {
  id: string;
  order_id: string | null;
  product_name: string;
  vendor: string | null;
  key_hint: string | null;
  seats: number | null;
  starts_on: string | null;
  expires_on: string | null;
  status: string;
  orders: { order_number: string } | null;
};

export async function listLicenses(db: SupabaseClient, userId: string, orderId?: string) {
  let query = db
    .from("licenses")
    .select(
      "id, order_id, product_name, vendor, key_hint, seats, starts_on, expires_on, status, orders(order_number)",
    )
    .eq("user_id", userId);
  if (orderId) query = query.eq("order_id", orderId);
  const { data, error } = await query
    .order("expires_on", { ascending: true, nullsFirst: false })
    .limit(200);
  if (error) throw new Error("Your licenses could not be read.");
  return (data ?? []) as unknown as License[];
}

export type Invoice = {
  id: string;
  invoice_number: string;
  order_id: string;
  amount: number | string;
  currency: string;
  status: InvoiceStatus;
  payment_method: string | null;
  payment_reference: string | null;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  orders: { order_number: string } | null;
};

const INVOICE_COLUMNS =
  "id, invoice_number, order_id, amount, currency, status, payment_method, payment_reference, issued_at, due_at, paid_at, orders(order_number)";

/** Only invoices that were issued: a draft is never the customer's business. */
export async function listInvoices(db: SupabaseClient, userId: string, orderId?: string) {
  let query = db
    .from("invoices")
    .select(INVOICE_COLUMNS)
    .eq("user_id", userId)
    .neq("status", "draft")
    .not("issued_at", "is", null);
  if (orderId) query = query.eq("order_id", orderId);
  const { data, error } = await query.order("issued_at", { ascending: false }).limit(200);
  if (error) throw new Error("Your invoices could not be read.");
  return (data ?? []) as unknown as Invoice[];
}

export async function getInvoice(db: SupabaseClient, userId: string, invoiceNumber: string) {
  if (!INVOICE_NUMBER.test(invoiceNumber)) return null;
  const { data, error } = await db
    .from("invoices")
    .select(INVOICE_COLUMNS)
    .eq("invoice_number", invoiceNumber)
    .eq("user_id", userId)
    .neq("status", "draft")
    .not("issued_at", "is", null)
    .maybeSingle();
  if (error) throw new Error("The invoice could not be read.");
  return data as unknown as Invoice | null;
}

export type Ticket = {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  orders: { order_number: string } | null;
  licenses: { product_name: string } | null;
};

const TICKET_COLUMNS =
  "id, ticket_number, subject, description, priority, status, created_at, updated_at, orders(order_number), licenses(product_name)";

export async function listTickets(db: SupabaseClient, userId: string, orderId?: string) {
  let query = db.from("support_tickets").select(TICKET_COLUMNS).eq("user_id", userId);
  if (orderId) query = query.eq("order_id", orderId);
  const { data, error } = await query.order("updated_at", { ascending: false }).limit(200);
  if (error) throw new Error("Your tickets could not be read.");
  return (data ?? []) as unknown as Ticket[];
}

export type Reply = { id: string; author_id: string | null; body: string; created_at: string };

export async function getTicket(db: SupabaseClient, userId: string, ticketNumber: string) {
  if (!TICKET_NUMBER.test(ticketNumber)) return null;
  const { data: ticket, error } = await db
    .from("support_tickets")
    .select(TICKET_COLUMNS)
    .eq("ticket_number", ticketNumber)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("The ticket could not be read.");
  if (!ticket) return null;
  const replies = await db
    .from("ticket_replies")
    .select("id, author_id, body, created_at")
    .eq("ticket_id", ticket.id)
    .eq("is_internal", false)
    .order("created_at")
    .limit(500);
  if (replies.error) throw new Error("The ticket could not be read.");
  return { ticket: ticket as unknown as Ticket, replies: (replies.data ?? []) as Reply[] };
}

export type Notice = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

export async function listNotices(db: SupabaseClient, userId: string, unreadOnly = false) {
  let query = db
    .from("notifications")
    .select("id, title, body, link, read_at, created_at")
    .eq("user_id", userId);
  if (unreadOnly) query = query.is("read_at", null);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(unreadOnly ? 5 : 100);
  if (error) throw new Error("Your notifications could not be read.");
  return (data ?? []) as Notice[];
}

export async function unreadCount(db: SupabaseClient, userId: string) {
  const { count } = await db
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}
