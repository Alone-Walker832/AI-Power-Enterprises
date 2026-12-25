import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { company } from "@/data/companyData";
import { formatDateTime, label } from "@/lib/admin/format";
import { getContact } from "@/lib/public-data";
import { getCartLines, type Order, type OrderItem } from "./data.server";
import type { OrderDocument } from "./document";
import { amountText, PAYMENT_LABELS, PRICE_TO_BE_DISCUSSED, STATUS_TEXT } from "./shared";

const letterhead = async () => {
  const contact = await getContact();
  return {
    name: company.name,
    address: contact.address,
    phone: contact.phone,
    email: contact.emailSales,
  };
};

/** The slip for an order, with the status and amount as they are now. */
export async function orderSlip(order: Order, items: OrderItem[]): Promise<OrderDocument> {
  const address = [order.shipping_address?.address, order.shipping_address?.city]
    .filter(Boolean)
    .join(", ");
  return {
    title: "Order slip",
    number: order.order_number,
    date: formatDateTime(order.created_at),
    status: STATUS_TEXT[order.status].label,
    company: await letterhead(),
    customer: {
      name: order.contact_name,
      ...(order.company && { company: order.company }),
      phone: order.contact_phone,
      email: order.contact_email,
      ...(address && { address }),
    },
    ...(order.payment_method && { payment: PAYMENT_LABELS[order.payment_method] }),
    ...(order.customer_note && { note: order.customer_note }),
    items: items.map((item) => ({
      name: item.name,
      type: label(item.item_type),
      quantity: item.quantity,
    })),
    amount:
      order.agreed_amount === null
        ? PRICE_TO_BE_DISCUSSED
        : `Agreed amount: ${amountText(order.agreed_amount, order.currency)}`,
    footer:
      "This slip records your order request. It is not an invoice or a receipt of payment. The status shown is the status at the time it was opened.",
  };
}

/** The saved cart as a request for a quotation. Null when there is nothing on sale in it. */
export async function quotation(
  db: SupabaseClient,
  user: { id: string; email?: string | undefined },
): Promise<OrderDocument | null> {
  const [lines, profile] = await Promise.all([
    getCartLines(db, user.id),
    db.from("profiles").select("full_name, company, phone").eq("id", user.id).maybeSingle(),
  ]);
  const items = lines.filter((line) => line.href);
  if (items.length === 0) return null;
  const details = profile.data;
  return {
    title: "Quotation request",
    date: formatDateTime(new Date().toISOString()),
    company: await letterhead(),
    customer: {
      name: details?.full_name || user.email || "Customer",
      ...(details?.company && { company: details.company }),
      ...(details?.phone && { phone: details.phone }),
      ...(user.email && { email: user.email }),
    },
    items: items.map((line) => ({
      name: line.name,
      type: label(line.kind),
      quantity: line.quantity,
    })),
    amount: PRICE_TO_BE_DISCUSSED,
    footer:
      "This is a list of items for which a quotation is requested. It is not an offer, an order or an invoice. Our team confirms availability and price with you.",
  };
}
