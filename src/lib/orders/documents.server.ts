import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { company } from "@/data/companyData";
import { formatDateTime, label } from "@/lib/admin/format";
import { getContact } from "@/lib/public-data";
import { getCartLines, type Order, type OrderItem } from "./data.server";
import type { OrderDocument } from "./document";
import type { Invoice } from "@/lib/dashboard/data.server";
import { INVOICE_STATUS_LABELS } from "@/lib/dashboard/shared";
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

const orderCustomer = (order: Order): OrderDocument["customer"] => {
  const address = [order.shipping_address?.address, order.shipping_address?.city]
    .filter(Boolean)
    .join(", ");
  return {
    name: order.contact_name,
    ...(order.company && { company: order.company }),
    phone: order.contact_phone,
    email: order.contact_email,
    ...(address && { address }),
  };
};

const orderLines = (items: OrderItem[]) =>
  items.map((item) => ({ name: item.name, type: label(item.item_type), quantity: item.quantity }));

const orderAmount = (order: Order) =>
  order.agreed_amount === null
    ? PRICE_TO_BE_DISCUSSED
    : `Agreed amount: ${amountText(order.agreed_amount, order.currency)}`;

const QUOTATION_FOOTER =
  "This is a list of items for which a quotation is requested. It is not an offer, an order or an invoice. Our team confirms availability and price with you.";

/** The slip for an order, with the status and amount as they are now. */
export async function orderSlip(order: Order, items: OrderItem[]): Promise<OrderDocument> {
  return {
    title: "Order slip",
    number: order.order_number,
    date: formatDateTime(order.created_at),
    status: STATUS_TEXT[order.status].label,
    company: await letterhead(),
    customer: orderCustomer(order),
    ...(order.payment_method && { payment: PAYMENT_LABELS[order.payment_method] }),
    ...(order.customer_note && { note: order.customer_note }),
    items: orderLines(items),
    amount: orderAmount(order),
    footer:
      "This slip records your order request. It is not an invoice or a receipt of payment. The status shown is the status at the time it was opened.",
  };
}

/** The quotation request that an order was made of, to print again. */
export async function orderQuotation(order: Order, items: OrderItem[]): Promise<OrderDocument> {
  return {
    title: "Quotation request",
    number: order.order_number,
    date: formatDateTime(order.created_at),
    company: await letterhead(),
    customer: orderCustomer(order),
    items: orderLines(items),
    amount: orderAmount(order),
    footer: QUOTATION_FOOTER,
  };
}

/** An issued invoice. The amount is the invoice's own, fixed when it was created. */
export async function invoiceDocument(
  invoice: Invoice,
  order: Order,
  items: OrderItem[],
): Promise<OrderDocument> {
  const method = invoice.payment_method as keyof typeof PAYMENT_LABELS | null;
  const details: [string, string][] = [["Order number", order.order_number]];
  if (invoice.due_at) details.push(["Due", formatDateTime(invoice.due_at)]);
  if (invoice.paid_at) details.push(["Paid", formatDateTime(invoice.paid_at)]);
  if (invoice.payment_reference) details.push(["Payment reference", invoice.payment_reference]);
  return {
    title: "Invoice",
    number: invoice.invoice_number,
    numberLabel: "Invoice number",
    date: formatDateTime(invoice.issued_at),
    status: INVOICE_STATUS_LABELS[invoice.status],
    details,
    company: await letterhead(),
    customer: orderCustomer(order),
    ...(method && { payment: PAYMENT_LABELS[method] }),
    items: orderLines(items),
    amount: `Total: ${amountText(invoice.amount, invoice.currency)}`,
    footer:
      invoice.status === "void"
        ? "This invoice has been cancelled. Nothing is to be paid against it."
        : "The amount is the one agreed for the order above. Please contact our team with any question about this invoice.",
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
    footer: QUOTATION_FOOTER,
  };
}
