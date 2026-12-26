"use server";

/**
 * What a customer changes in their account. Every statement is limited to the caller's own rows by
 * row level security, which also refuses a blocked account, whatever ids are sent.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isUuid } from "@/lib/admin/text";
import { requireUser } from "@/lib/auth/session";
import {
  addressSchema,
  fieldErrors,
  formText,
  profileSchema,
  type FormState,
} from "@/lib/auth/schemas";
import { replySchema, ticketSchema } from "@/lib/dashboard/schema";
import { accountLink, supportError, TICKET_NUMBER } from "@/lib/dashboard/shared";
import { ORDER_NUMBER } from "@/lib/orders/shared";

export type AccountResult = { status: "success" | "error"; message: string };

const SAVE_FAILED = "We could not save your changes. Please try again.";
const FAILED: AccountResult = { status: "error", message: "That did not work. Please try again." };
const done = (message: string): AccountResult => ({ status: "success", message });

const textFields = <K extends string>(data: FormData, names: readonly K[]) =>
  Object.fromEntries(names.map((name) => [name, formText(data, name)])) as Record<K, string>;

const nullable = (value: string) => value || null;

// ── profile and addresses ────────────────────────────────────────────
export async function updateProfile(_: FormState, data: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/dashboard/profile");
  const values = textFields(data, ["full_name", "company", "phone"]);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const { full_name, company, phone } = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({ full_name, company: nullable(company), phone: nullable(phone) })
    .eq("id", user.id);
  if (error) return { status: "error", message: SAVE_FAILED, values };

  revalidatePath("/dashboard", "layout");
  return { status: "success", message: "Profile saved.", values };
}

/** Adds an address, or changes the one named by the hidden "id". */
export async function saveAddress(_: FormState, data: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/dashboard/profile");
  const values = textFields(data, [
    "label",
    "full_name",
    "phone",
    "line1",
    "line2",
    "city",
    "region",
    "postal_code",
    "is_default",
  ]);
  const parsed = addressSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };
  const id = formText(data, "id");
  if (id && !isUuid(id)) return { status: "error", message: SAVE_FAILED, values };

  const { count } = await supabase
    .from("addresses")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (!id && (count ?? 0) >= 20) {
    return { status: "error", message: "You can keep up to 20 addresses.", values };
  }

  const address = {
    ...parsed.data,
    label: nullable(parsed.data.label),
    line2: nullable(parsed.data.line2),
    region: nullable(parsed.data.region),
    postal_code: nullable(parsed.data.postal_code),
    // The first address is the default one; the database keeps it to exactly one.
    ...((values.is_default === "on" || !count) && { is_default: true }),
  };
  const { data: saved, error } = id
    ? await supabase
        .from("addresses")
        .update(address)
        .eq("id", id)
        .eq("user_id", user.id)
        .select("id")
    : await supabase
        .from("addresses")
        .insert({ ...address, user_id: user.id })
        .select("id");
  if (error || !saved?.length) return { status: "error", message: SAVE_FAILED, values };

  revalidatePath("/dashboard", "layout");
  return { status: "success", message: "Address saved.", values };
}

export async function setDefaultAddress(id: string): Promise<AccountResult> {
  const { supabase, user } = await requireUser("/dashboard/profile");
  if (!isUuid(id)) return FAILED;
  const { data, error } = await supabase
    .from("addresses")
    .update({ is_default: true })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error || !data?.length) return FAILED;
  revalidatePath("/dashboard", "layout");
  return done("Default address changed.");
}

export async function deleteAddress(id: string): Promise<AccountResult> {
  const { supabase, user } = await requireUser("/dashboard/profile");
  if (!isUuid(id)) return FAILED;
  const { data, error } = await supabase
    .from("addresses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("is_default");
  if (error || !data?.length) return FAILED;

  // Another address takes over, so there is still a default one.
  if (data[0]!.is_default) {
    const { data: next } = await supabase
      .from("addresses")
      .select("id")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (next) await supabase.from("addresses").update({ is_default: true }).eq("id", next.id);
  }
  revalidatePath("/dashboard", "layout");
  return done("Address removed.");
}

// ── support tickets ──────────────────────────────────────────────────
export async function createTicket(_: FormState, data: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/dashboard/support/new");
  const values = textFields(data, ["subject", "priority", "description", "order", "license"]);
  const parsed = ticketSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  let orderId: string | null = null;
  if (values.order) {
    const { data: order } = ORDER_NUMBER.test(values.order)
      ? await supabase
          .from("orders")
          .select("id")
          .eq("order_number", values.order)
          .eq("user_id", user.id)
          .maybeSingle()
      : { data: null };
    if (!order) {
      return { status: "error", errors: { order: "Choose one of your orders." }, values };
    }
    orderId = order.id;
  }
  if (values.license && !isUuid(values.license)) {
    return { status: "error", errors: { license: "Choose one of your licenses." }, values };
  }

  // The database checks that the order and license are this customer's, and limits the rate.
  const { data: ticket, error } = await supabase
    .from("support_tickets")
    .insert({
      ...parsed.data,
      user_id: user.id,
      order_id: orderId,
      license_id: values.license || null,
    })
    .select("ticket_number")
    .single();
  if (error || !ticket) {
    return { status: "error", message: supportError(error?.message ?? ""), values };
  }

  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/support/${ticket.ticket_number}?created=1`);
}

/** The customer's own ticket, or null. */
async function ownTicket(ticketNumber: string) {
  const session = await requireUser("/dashboard/support");
  if (!TICKET_NUMBER.test(ticketNumber)) return { ...session, ticket: null };
  const { data } = await session.supabase
    .from("support_tickets")
    .select("id, status")
    .eq("ticket_number", ticketNumber)
    .eq("user_id", session.user.id)
    .maybeSingle();
  return { ...session, ticket: data as { id: string; status: string } | null };
}

export async function replyToOwnTicket(
  ticketNumber: string,
  _: FormState,
  data: FormData,
): Promise<FormState> {
  const { supabase, ticket } = await ownTicket(ticketNumber);
  const values = textFields(data, ["body"]);
  if (!ticket) return { status: "error", message: "That ticket was not found.", values };
  if (ticket.status === "closed") {
    return { status: "error", message: "This ticket is closed. Please open a new one.", values };
  }
  const parsed = replySchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const { error } = await supabase
    .from("ticket_replies")
    .insert({ ticket_id: ticket.id, body: parsed.data.body, is_internal: false });
  if (error) return { status: "error", message: supportError(error.message), values };

  revalidatePath("/dashboard", "layout");
  return { status: "success", message: "Reply sent." };
}

export async function closeOwnTicket(ticketNumber: string): Promise<AccountResult> {
  const { supabase, ticket } = await ownTicket(ticketNumber);
  if (!ticket) return FAILED;
  const { data, error } = await supabase
    .from("support_tickets")
    .update({ status: "closed" })
    .eq("id", ticket.id)
    .neq("status", "closed")
    .select("id");
  if (error || !data?.length) return FAILED;
  revalidatePath("/dashboard", "layout");
  return done("Ticket closed.");
}

// ── notifications ────────────────────────────────────────────────────
export async function setNoticeRead(id: string, read: boolean): Promise<AccountResult> {
  const { supabase, user } = await requireUser("/dashboard/notifications");
  if (!isUuid(id)) return FAILED;
  const { data, error } = await supabase
    .from("notifications")
    .update({ read_at: read ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error || !data?.length) return FAILED;
  revalidatePath("/dashboard", "layout");
  return done(read ? "Marked as read." : "Marked as unread.");
}

export async function markAllNoticesRead(): Promise<AccountResult> {
  const { supabase, user } = await requireUser("/dashboard/notifications");
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) return FAILED;
  revalidatePath("/dashboard", "layout");
  return done("All marked as read.");
}

/** Marks the notice read and goes to the page it is about. */
export async function openNotice(id: string): Promise<void> {
  const { supabase, user } = await requireUser("/dashboard/notifications");
  let target: string | null = null;
  if (isUuid(id)) {
    const { data } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("link");
    target = accountLink(data?.[0]?.link);
    revalidatePath("/dashboard", "layout");
  }
  redirect(target ?? "/dashboard/notifications");
}
