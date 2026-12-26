import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ContactButtons } from "@/components/admin/contact-buttons";
import { inputClass, textareaClass } from "@/components/admin/input-class";
import { OrderInvoices, OrderLicenses, OrderTickets } from "@/components/admin/order-support";
import { Badge, Cell, PageHeader, Panel, RowLink, StatusBadge, Table } from "@/components/admin/ui";
import {
  addOrderNote,
  addPaymentRecord,
  changeOrderStatus,
  setAgreedAmount,
} from "@/lib/admin/actions/operations";
import { unwrap } from "@/lib/admin/errors";
import { formatAmount, formatDateTime, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import {
  blockedReason,
  NEXT_ORDER_STATUSES,
  PAYMENT_METHODS,
  type OrderStatus,
} from "@/lib/admin/order-status";
import { contactName, contactsById } from "@/lib/admin/queries";
import { isUuid } from "@/lib/admin/text";

const MethodOptions = () =>
  PAYMENT_METHODS.map((method) => (
    <option key={method} value={method}>
      {label(method)}
    </option>
  ));

function Address({ value }: { value: unknown }) {
  if (!value || typeof value !== "object") return <>—</>;
  // Street before city: the database does not keep the order the keys were written in.
  const { address, city, ...rest } = value as Record<string, unknown>;
  const lines = [address, ...Object.values(rest), city].filter(
    (part): part is string => typeof part === "string" && part.length > 0,
  );
  return <>{lines.join(", ") || "—"}</>;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { home, supabase } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const order = unwrap(await supabase.from("orders").select("*").eq("id", id).maybeSingle());
  if (!order) notFound();

  const [items, history, notes, payments, amounts] = await Promise.all([
    supabase
      .from("order_items")
      .select("*, products(stock), servers(stock)")
      .eq("order_id", id)
      .order("created_at"),
    supabase.from("order_status_history").select("*").eq("order_id", id).order("created_at"),
    supabase
      .from("order_internal_notes")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("order_payment_records")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("order_amount_history")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: false }),
  ]).then((results) => results.map((result) => unwrap(result) ?? []));

  const people = await contactsById(supabase, [
    order.user_id,
    ...history!.map((entry) => entry.changed_by),
    ...notes!.map((note) => note.author_id),
    ...payments!.map((payment) => payment.recorded_by),
    ...amounts!.map((change) => change.changed_by),
  ]);
  const account = people.get(order.user_id);
  const status = order.status as OrderStatus;
  const next = NEXT_ORDER_STATUSES[status];
  const facts = {
    status,
    agreedAmount: order.agreed_amount,
    paymentMethod: order.payment_method,
    paymentVerified: payments!.some((payment) => payment.verified),
  };
  // Only steps that can be taken now get a button; the others say what is missing.
  const open = next.filter((to) => blockedReason(facts, to) === null);
  const closed = next.filter((to) => blockedReason(facts, to) !== null);
  const fixed = status === "paid" || status === "completed" || status === "cancelled";
  const [invoices, licenses, tickets] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, invoice_number, status, amount, currency")
      .eq("order_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("licenses")
      .select("id, product_name, expires_on, status")
      .eq("order_id", id)
      .order("created_at"),
    supabase
      .from("support_tickets")
      .select("id, ticket_number, subject, status")
      .eq("order_id", id)
      .order("created_at", { ascending: false }),
  ]).then(([a, b, c]) => [unwrap(a) ?? [], unwrap(b) ?? [], unwrap(c) ?? []] as const);
  const hasServices = items!.some((item) => item.item_type === "service");
  const message = `Assalam o Alaikum ${order.contact_name}, this is AI Power Enterprises about your order ${order.order_number}.`;

  return (
    <>
      <PageHeader
        title={order.order_number}
        description={`Placed ${formatDateTime(order.created_at)}`}
        back={{ href: `${home}/orders`, label: "Orders" }}
      >
        <StatusBadge value={status} />
      </PageHeader>

      <Panel title="Status">
        {next.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            This order is {label(status).toLowerCase()} and cannot change any more.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {open.map((to) => (
                <ConfirmButton
                  key={to}
                  action={changeOrderStatus.bind(null, id, status, to)}
                  title={`Move to “${label(to)}”?`}
                  description={
                    to === "cancelled"
                      ? "The order is closed and any stock taken for it is returned. This cannot be undone."
                      : to === "approved"
                        ? "Stock is taken for the items whose stock is counted. The customer sees the new status."
                        : "The customer sees the new status. It cannot be moved back."
                  }
                  confirmLabel={label(to)}
                  destructive={to === "cancelled"}
                  variant={to === "cancelled" ? "outline" : "default"}
                  className="h-10 rounded-xl"
                >
                  {label(to)}
                </ConfirmButton>
              ))}
            </div>
            {closed.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {closed.map((to) => (
                  <li key={to}>
                    <strong className="text-foreground">{label(to)}:</strong>{" "}
                    {blockedReason(facts, to)}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Customer">
          <dl className="space-y-1.5 text-sm">
            {[
              ["Name", order.contact_name],
              ["Company", order.company || "—"],
              ["Phone", order.contact_phone],
              ["Email", order.contact_email],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="text-right font-medium break-all">{value}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Address</dt>
              <dd className="text-right font-medium">
                <Address value={order.shipping_address} />
              </dd>
            </div>
          </dl>
          {order.customer_note && (
            <p className="mt-3 rounded-xl bg-muted/50 p-3 text-sm whitespace-pre-wrap">
              {order.customer_note}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <ContactButtons
              phone={order.contact_phone}
              email={order.contact_email}
              subject={`Your order ${order.order_number}`}
              message={message}
            />
            {account && <RowLink href={`${home}/customers/${order.user_id}`}>View account</RowLink>}
          </div>
        </Panel>

        <Panel title="Amount and payment method">
          <p className="mb-3 text-sm text-muted-foreground">
            The customer sees an amount only after you save one. Current:{" "}
            <strong className="text-foreground">
              {formatAmount(order.agreed_amount, order.currency)}
            </strong>
          </p>
          {fixed ? (
            <p className="text-sm text-muted-foreground">
              The order is {label(status).toLowerCase()}: the amount and payment method can no
              longer change.
            </p>
          ) : (
            <ActionForm action={setAgreedAmount.bind(null, id)} className="space-y-3">
              <label className="block text-sm font-medium">
                Agreed amount ({order.currency})
                <input
                  name="agreed_amount"
                  inputMode="decimal"
                  defaultValue={order.agreed_amount ?? ""}
                  placeholder="Leave empty for “to be discussed”"
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Payment method
                <select
                  name="payment_method"
                  defaultValue={order.payment_method ?? ""}
                  className={inputClass}
                >
                  <option value="">— Not chosen —</option>
                  <MethodOptions />
                </select>
              </label>
              <SubmitButton>Save</SubmitButton>
            </ActionForm>
          )}
          {amounts!.length > 0 && (
            <div className="mt-4 border-t border-border/60 pt-3">
              <h3 className="text-sm font-semibold">Amount history</h3>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {amounts!.map((change) => (
                  <li key={change.id}>
                    {formatAmount(change.old_amount, change.currency)} →{" "}
                    <strong className="text-foreground">
                      {formatAmount(change.new_amount, change.currency)}
                    </strong>{" "}
                    · {contactName(people.get(change.changed_by))} ·{" "}
                    {formatDateTime(change.created_at)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Items">
        {items!.length === 0 ? (
          <p className="text-sm text-muted-foreground">This order has no items.</p>
        ) : (
          <Table head={["Item", "Type", "Quantity", "In stock now", "Note"]}>
            {items!.map((item) => (
              <tr key={item.id}>
                <Cell className="font-medium">{item.name}</Cell>
                <Cell>{label(item.item_type)}</Cell>
                <Cell>{item.quantity}</Cell>
                <Cell>
                  {(item.products ?? item.servers)
                    ? ((item.products ?? item.servers).stock ?? "Not counted")
                    : "—"}
                </Cell>
                <Cell>{item.notes || "—"}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Payment verification">
          <ul className="mb-4 space-y-2">
            {payments!.map((payment) => (
              <li key={payment.id} className="rounded-xl border border-border/60 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{label(payment.method)}</span>
                  <Badge tone={payment.verified ? "good" : "warn"}>
                    {payment.verified ? "Verified" : "Not verified"}
                  </Badge>
                </div>
                {payment.reference && <p className="break-all">Reference: {payment.reference}</p>}
                {payment.note && <p className="whitespace-pre-wrap">{payment.note}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  {contactName(people.get(payment.recorded_by))} ·{" "}
                  {formatDateTime(payment.created_at)}
                </p>
              </li>
            ))}
            {payments!.length === 0 && (
              <li className="text-sm text-muted-foreground">Nothing recorded yet.</li>
            )}
          </ul>
          <ActionForm action={addPaymentRecord.bind(null, id)} className="space-y-3" resetOnSuccess>
            <select
              name="method"
              aria-label="Payment method received"
              defaultValue={order.payment_method ?? "bank_transfer"}
              className={inputClass}
            >
              <MethodOptions />
            </select>
            <input
              name="reference"
              maxLength={120}
              placeholder="Transaction or cheque reference"
              aria-label="Reference"
              className={inputClass}
            />
            <textarea
              name="note"
              rows={2}
              maxLength={2000}
              placeholder="What was checked"
              aria-label="Verification note"
              className={textareaClass}
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="verified" className="size-5 accent-primary" />I have
              verified this payment
            </label>
            <p className="text-xs text-muted-foreground">
              Records cannot be edited or removed. Never write card numbers or passwords.
            </p>
            <SubmitButton>Add record</SubmitButton>
          </ActionForm>
        </Panel>

        <Panel title="Internal notes (never shown to the customer)">
          <ActionForm
            action={addOrderNote.bind(null, id)}
            className="mb-4 space-y-2"
            resetOnSuccess
          >
            <textarea
              name="body"
              rows={3}
              maxLength={4000}
              aria-label="New internal note"
              placeholder="Add a note for your team"
              className={textareaClass}
            />
            <SubmitButton>Add note</SubmitButton>
          </ActionForm>
          <ul className="space-y-2">
            {notes!.map((note) => (
              <li key={note.id} className="rounded-xl bg-muted/50 p-3 text-sm">
                <p className="whitespace-pre-wrap">{note.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {contactName(people.get(note.author_id))} · {formatDateTime(note.created_at)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <OrderInvoices
          home={home}
          order={{
            id,
            userId: order.user_id,
            status,
            agreedAmount: order.agreed_amount,
            currency: order.currency,
            paymentMethod: order.payment_method,
          }}
          invoices={invoices}
        />
        <OrderLicenses
          home={home}
          orderId={id}
          hasAccount={Boolean(order.user_id)}
          hasServices={hasServices}
          licenses={licenses}
        />
      </div>

      <OrderTickets
        home={home}
        orderId={id}
        orderNumber={order.order_number}
        hasAccount={Boolean(order.user_id)}
        tickets={tickets}
      />

      <Panel title="Status history">
        <ol className="space-y-2 text-sm">
          {history!.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-2">
              <StatusBadge value={entry.to_status} />
              <span className="text-muted-foreground">
                {formatDateTime(entry.created_at)}
                {entry.changed_by ? ` by ${contactName(people.get(entry.changed_by))}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}
