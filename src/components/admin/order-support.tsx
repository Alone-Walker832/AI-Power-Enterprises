/** The invoice, licenses and tickets that belong to one order, and the forms that create them. */
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { inputClass, textareaClass } from "@/components/admin/input-class";
import { PaymentOptions } from "@/components/admin/invoice-panels";
import { Panel, RowLink, StatusBadge } from "@/components/admin/ui";
import { createInvoice, createLicense, createOrderTicket } from "@/lib/admin/actions/support";
import { formatAmount, formatDate, licenseState } from "@/lib/admin/format";
import { PRIORITY_LABELS, TICKET_PRIORITIES } from "@/lib/dashboard/shared";

const none = "text-sm text-muted-foreground";
const row =
  "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 p-3 text-sm";
const NO_ACCOUNT = "This order has no customer account.";

export function OrderInvoices({
  home,
  order,
  invoices,
}: {
  home: string;
  order: {
    id: string;
    userId: string | null;
    status: string;
    agreedAmount: number | string | null;
    currency: string;
    paymentMethod: string | null;
  };
  invoices: {
    id: string;
    invoice_number: string;
    status: string;
    amount: number | string;
    currency: string;
  }[];
}) {
  const open = invoices.some((invoice) => invoice.status !== "void");
  const reason = !order.userId
    ? NO_ACCOUNT
    : order.status === "cancelled"
      ? "A cancelled order is not invoiced."
      : order.agreedAmount === null
        ? "Record the agreed amount first."
        : null;

  return (
    <Panel title="Invoice">
      {invoices.length > 0 && (
        <ul className="mb-4 space-y-2">
          {invoices.map((invoice) => (
            <li key={invoice.id} className={row}>
              <RowLink href={`${home}/invoices/${invoice.id}`}>{invoice.invoice_number}</RowLink>
              <span>{formatAmount(invoice.amount, invoice.currency)}</span>
              <StatusBadge value={invoice.status} />
            </li>
          ))}
        </ul>
      )}
      {open ? null : reason ? (
        <p className={none}>{reason}</p>
      ) : (
        <ActionForm action={createInvoice.bind(null, order.id)} className="space-y-3">
          <p className={none}>
            Amount {formatAmount(order.agreedAmount, order.currency)}, copied from the order.
          </p>
          <label className="block text-sm font-medium">
            Due date (optional)
            <input type="date" name="due_date" className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Payment method (optional)
            <select
              name="payment_method"
              defaultValue={order.paymentMethod ?? ""}
              className={inputClass}
            >
              <option value="">— Not chosen —</option>
              <PaymentOptions />
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="issue" className="size-5 accent-primary" />
            Issue it now (the customer sees it)
          </label>
          <SubmitButton>Create invoice</SubmitButton>
        </ActionForm>
      )}
    </Panel>
  );
}

export function OrderLicenses({
  home,
  orderId,
  hasAccount,
  hasServices,
  licenses,
}: {
  home: string;
  orderId: string;
  hasAccount: boolean;
  hasServices: boolean;
  licenses: { id: string; product_name: string; expires_on: string | null; status: string }[];
}) {
  const field = (name: string, text: string, extra: Record<string, unknown> = {}) => (
    <label className="block text-sm font-medium">
      {text}
      <input name={name} className={inputClass} {...extra} />
    </label>
  );
  return (
    <Panel title="Licenses and SLA">
      {licenses.length > 0 && (
        <ul className="mb-4 space-y-2">
          {licenses.map((license) => (
            <li key={license.id} className={row}>
              <RowLink href={`${home}/licenses/${license.id}`}>{license.product_name}</RowLink>
              <span>{formatDate(license.expires_on)}</span>
              <StatusBadge value={licenseState(license.status, license.expires_on)} />
            </li>
          ))}
        </ul>
      )}
      {!hasServices ? (
        <p className={none}>
          A license is created from an order with service items. Others can be added under SLA
          Expiry.
        </p>
      ) : !hasAccount ? (
        <p className={none}>{NO_ACCOUNT}</p>
      ) : (
        <ActionForm
          action={createLicense.bind(null, orderId)}
          className="grid gap-3 sm:grid-cols-2"
          resetOnSuccess
        >
          <div className="sm:col-span-2">
            {field("product_name", "Product or agreement", { maxLength: 200, required: true })}
          </div>
          {field("vendor", "Vendor (optional)", { maxLength: 120 })}
          {field("key_hint", "Key ending (optional)", {
            maxLength: 12,
            placeholder: "Last characters only",
          })}
          {field("seats", "Seats (optional)", { inputMode: "numeric", maxLength: 6 })}
          {field("starts_on", "Starts on (optional)", { type: "date" })}
          {field("expires_on", "Expires on", { type: "date", required: true })}
          <div className="self-end">
            <SubmitButton>Create license</SubmitButton>
          </div>
        </ActionForm>
      )}
    </Panel>
  );
}

export function OrderTickets({
  home,
  orderId,
  orderNumber,
  hasAccount,
  tickets,
}: {
  home: string;
  orderId: string;
  orderNumber: string;
  hasAccount: boolean;
  tickets: { id: string; ticket_number: string; subject: string; status: string }[];
}) {
  return (
    <Panel title="Support tickets">
      {tickets.length > 0 ? (
        <ul className="space-y-2">
          {tickets.map((ticket) => (
            <li key={ticket.id} className={row}>
              <RowLink href={`${home}/tickets/${ticket.id}`}>{ticket.ticket_number}</RowLink>
              <span className="min-w-0 flex-1 break-words">{ticket.subject}</span>
              <StatusBadge value={ticket.status} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={none}>No tickets about this order.</p>
      )}
      {hasAccount && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            Create a ticket about this order
          </summary>
          <ActionForm
            action={createOrderTicket.bind(null, orderId)}
            className="mt-3 space-y-3"
            resetOnSuccess
          >
            <input
              name="subject"
              aria-label="Subject"
              maxLength={200}
              defaultValue={`About order ${orderNumber}`}
              className={inputClass}
            />
            <select
              name="priority"
              aria-label="Priority"
              defaultValue="normal"
              className={inputClass}
            >
              {TICKET_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
            <textarea
              name="description"
              rows={3}
              maxLength={5000}
              aria-label="Message to the customer"
              placeholder="The customer sees this"
              className={textareaClass}
            />
            <SubmitButton>Create ticket</SubmitButton>
          </ActionForm>
        </details>
      )}
    </Panel>
  );
}
