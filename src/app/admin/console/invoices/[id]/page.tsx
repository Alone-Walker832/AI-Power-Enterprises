import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { inputClass } from "@/components/admin/input-class";
import { PaymentOptions } from "@/components/admin/invoice-panels";
import { PageHeader, Panel, RowLink, StatusBadge } from "@/components/admin/ui";
import { OrderSheet } from "@/components/orders/order-sheet";
import { markInvoicePaid, setInvoiceStatus, updateInvoice } from "@/lib/admin/actions/support";
import { unwrap } from "@/lib/admin/errors";
import { formatAmount, formatDateTime, label, toPakistanInput } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { contactName, contactsById } from "@/lib/admin/queries";
import { isUuid } from "@/lib/admin/text";
import type { Invoice } from "@/lib/dashboard/data.server";
import type { Order, OrderItem } from "@/lib/orders/data.server";
import { invoiceDocument } from "@/lib/orders/documents.server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { home, supabase } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const invoice = unwrap(await supabase.from("invoices").select("*").eq("id", id).maybeSingle());
  if (!invoice) notFound();

  const [order, items, history] = await Promise.all([
    supabase.from("orders").select("*").eq("id", invoice.order_id).single(),
    supabase
      .from("order_items")
      .select("id, name, item_type, quantity")
      .eq("order_id", invoice.order_id)
      .order("created_at")
      .order("name"),
    supabase.from("invoice_status_history").select("*").eq("invoice_id", id).order("created_at"),
  ]);
  const source = unwrap(order) as unknown as Order;
  const steps = unwrap(history)!;
  const people = await contactsById(supabase, [
    invoice.user_id,
    ...steps.map((step) => step.changed_by),
  ]);
  const sheet = await invoiceDocument(
    invoice as unknown as Invoice,
    source,
    unwrap(items) as unknown as OrderItem[],
  );
  const status = invoice.status as Invoice["status"];
  const open = status === "draft" || status === "issued";
  const differs =
    source.agreed_amount !== null && Number(source.agreed_amount) !== Number(invoice.amount);
  const canVoid = open || (status === "paid" && source.status === "cancelled");

  return (
    <>
      <PageHeader
        title={invoice.invoice_number}
        description={`${contactName(people.get(invoice.user_id))} · ${formatAmount(invoice.amount, invoice.currency)}`}
        back={{ href: `${home}/invoices`, label: "Invoices" }}
      >
        <StatusBadge value={status} />
      </PageHeader>

      {differs && open && (
        <p
          role="alert"
          className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
        >
          The order’s agreed amount is now {formatAmount(source.agreed_amount, source.currency)}. An
          invoice keeps the amount it was created with: void it and create a new one if it should
          change.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Actions">
          <p className="mb-3 text-sm">
            Order{" "}
            <RowLink href={`${home}/orders/${invoice.order_id}`}>{source.order_number}</RowLink>
          </p>
          {status === "draft" && (
            <p className="mb-3 text-sm text-muted-foreground">
              A draft is visible to administrators only.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {status === "draft" && (
              <ConfirmButton
                action={setInvoiceStatus.bind(null, id, "draft", "issued")}
                title="Issue this invoice?"
                description="The customer sees it in their account. The amount cannot be changed."
                confirmLabel="Issue invoice"
                className="h-10 rounded-xl"
              >
                Issue invoice
              </ConfirmButton>
            )}
            {canVoid && (
              <ConfirmButton
                action={setInvoiceStatus.bind(null, id, status as "draft", "void")}
                title="Void this invoice?"
                description="It stays on record as cancelled and cannot be used again."
                confirmLabel="Void invoice"
                destructive
                variant="outline"
                className="h-10 rounded-xl"
              >
                Void
              </ConfirmButton>
            )}
          </div>
          {!open && !canVoid && (
            <p className="text-sm text-muted-foreground">
              This invoice is {label(status).toLowerCase()} and cannot change any more.
            </p>
          )}

          {open && (
            <ActionForm
              action={updateInvoice.bind(null, id)}
              className="mt-4 space-y-3 border-t border-border/60 pt-4"
            >
              <label className="block text-sm font-medium">
                Due date (optional)
                <input
                  type="date"
                  name="due_date"
                  defaultValue={toPakistanInput(invoice.due_at).slice(0, 10)}
                  className={inputClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Payment method (optional)
                <select
                  key={invoice.payment_method ?? ""}
                  name="payment_method"
                  defaultValue={invoice.payment_method ?? ""}
                  className={inputClass}
                >
                  <option value="">— Not chosen —</option>
                  <PaymentOptions />
                </select>
              </label>
              <SubmitButton variant="secondary">Save details</SubmitButton>
            </ActionForm>
          )}

          {status === "issued" && (
            <ActionForm
              action={markInvoicePaid.bind(null, id)}
              className="mt-4 space-y-3 border-t border-border/60 pt-4"
            >
              <h3 className="text-sm font-semibold">Mark as paid</h3>
              <p className="text-xs text-muted-foreground">
                Only after you have checked the money arrived and added a verified payment record on
                the order.
              </p>
              <select
                key={invoice.payment_method ?? ""}
                name="payment_method"
                aria-label="Payment method received"
                defaultValue={invoice.payment_method ?? source.payment_method ?? "bank_transfer"}
                className={inputClass}
              >
                <PaymentOptions />
              </select>
              <input
                name="payment_reference"
                maxLength={120}
                aria-label="Payment reference"
                placeholder="Transaction or cheque reference"
                className={inputClass}
              />
              <SubmitButton>Mark as paid</SubmitButton>
            </ActionForm>
          )}
        </Panel>

        <Panel title="History">
          <ol className="space-y-2 text-sm">
            {steps.map((step) => (
              <li key={step.id} className="flex flex-wrap items-center gap-2">
                <StatusBadge value={step.new_status} />
                <span className="text-muted-foreground">
                  {formatDateTime(step.created_at)}
                  {step.changed_by ? ` by ${contactName(people.get(step.changed_by))}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel title={status === "draft" ? "Preview" : "What the customer sees"}>
        <OrderSheet document={sheet} />
      </Panel>
    </>
  );
}
