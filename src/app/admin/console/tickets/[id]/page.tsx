import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { ContactButtons } from "@/components/admin/contact-buttons";
import { inputClass, textareaClass } from "@/components/admin/input-class";
import { Badge, PageHeader, Panel, RowLink, StatusBadge } from "@/components/admin/ui";
import { replyToTicket, updateTicket } from "@/lib/admin/actions/operations";
import { unwrap } from "@/lib/admin/errors";
import { formatDate, formatDateTime, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { contactName, contactsById } from "@/lib/admin/queries";
import { isUuid } from "@/lib/admin/text";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { home, supabase } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const ticket = unwrap(
    await supabase.from("support_tickets").select("*").eq("id", id).maybeSingle(),
  );
  if (!ticket) notFound();
  const replies = unwrap(
    await supabase.from("ticket_replies").select("*").eq("ticket_id", id).order("created_at"),
  )!;
  const people = await contactsById(supabase, [
    ticket.user_id,
    ...replies.map((reply) => reply.author_id),
  ]);
  const customer = people.get(ticket.user_id);
  const [order, license] = await Promise.all([
    ticket.order_id
      ? supabase
          .from("orders")
          .select("id, order_number, status")
          .eq("id", ticket.order_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    ticket.license_id
      ? supabase
          .from("licenses")
          .select("id, product_name, expires_on")
          .eq("id", ticket.license_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  const linkedOrder = unwrap(order);
  const linkedLicense = unwrap(license);

  return (
    <>
      <PageHeader
        title={ticket.subject}
        description={`${ticket.ticket_number} · opened ${formatDateTime(ticket.created_at)}`}
        back={{ href: `${home}/tickets`, label: "Tickets" }}
      >
        <StatusBadge value={ticket.status} />
        <StatusBadge value={ticket.priority} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title={contactName(customer)}>
            <p className="text-sm whitespace-pre-wrap">{ticket.description}</p>
          </Panel>

          {replies.map((reply) => (
            <Panel
              key={reply.id}
              className={reply.is_internal ? "border-amber-500/40 bg-amber-500/5" : ""}
            >
              <p className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {contactName(people.get(reply.author_id))}
                </span>
                {reply.is_internal && <Badge tone="warn">Internal note</Badge>}
                {formatDateTime(reply.created_at)}
              </p>
              <p className="text-sm whitespace-pre-wrap">{reply.body}</p>
            </Panel>
          ))}

          <Panel title="Reply to the customer">
            <ActionForm action={replyToTicket.bind(null, id)} className="space-y-3" resetOnSuccess>
              <textarea
                name="body"
                rows={4}
                maxLength={5000}
                aria-label="Reply to the customer"
                placeholder="The customer sees this and is notified"
                className={textareaClass}
              />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="waiting" className="size-5 accent-primary" />
                Mark as waiting for the customer
              </label>
              <SubmitButton>Send reply</SubmitButton>
            </ActionForm>
          </Panel>

          <Panel title="Internal note" className="border-amber-500/40 bg-amber-500/5">
            <ActionForm action={replyToTicket.bind(null, id)} className="space-y-3" resetOnSuccess>
              <input type="hidden" name="internal" value="on" />
              <textarea
                name="body"
                rows={3}
                maxLength={5000}
                aria-label="Internal note"
                placeholder="For your team. The customer never sees it."
                className={textareaClass}
              />
              <SubmitButton variant="secondary">Add note</SubmitButton>
            </ActionForm>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Status">
            <ActionForm action={updateTicket.bind(null, id)} className="space-y-3">
              <label className="block text-sm font-medium">
                Status
                <select
                  key={ticket.status}
                  name="status"
                  defaultValue={ticket.status}
                  className={inputClass}
                >
                  {["open", "in_progress", "waiting_customer", "resolved", "closed"].map(
                    (value) => (
                      <option key={value} value={value}>
                        {label(value)}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Priority
                <select
                  key={ticket.priority}
                  name="priority"
                  defaultValue={ticket.priority}
                  className={inputClass}
                >
                  {["low", "normal", "high", "critical"].map((value) => (
                    <option key={value} value={value}>
                      {label(value)}
                    </option>
                  ))}
                </select>
              </label>
              <SubmitButton>Update</SubmitButton>
            </ActionForm>
          </Panel>
          {(linkedOrder || linkedLicense) && (
            <Panel title="About">
              <ul className="space-y-2 text-sm">
                {linkedOrder && (
                  <li className="flex flex-wrap items-center gap-2">
                    Order
                    <RowLink href={`${home}/orders/${linkedOrder.id}`}>
                      {linkedOrder.order_number}
                    </RowLink>
                    <StatusBadge value={linkedOrder.status} />
                  </li>
                )}
                {linkedLicense && (
                  <li>
                    License{" "}
                    <RowLink href={`${home}/licenses/${linkedLicense.id}`}>
                      {linkedLicense.product_name}
                    </RowLink>
                    {linkedLicense.expires_on && ` · ends ${formatDate(linkedLicense.expires_on)}`}
                  </li>
                )}
              </ul>
            </Panel>
          )}
          <Panel title="Customer">
            <p className="mb-3 text-sm break-all">{customer?.email}</p>
            <ContactButtons
              phone={customer?.phone}
              email={customer?.email}
              subject={`${ticket.ticket_number}: ${ticket.subject}`}
              message={`Assalam o Alaikum ${contactName(customer)}, this is AI Power Enterprises about ticket ${ticket.ticket_number}.`}
            />
            <p className="mt-3 text-sm">
              <RowLink href={`${home}/customers/${ticket.user_id}`}>View account</RowLink>
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
