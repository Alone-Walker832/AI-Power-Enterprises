import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ContactButtons } from "@/components/admin/contact-buttons";
import { inputClass } from "@/components/admin/input-class";
import { Badge, Cell, PageHeader, Panel, RowLink, StatusBadge, Table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { setCustomerBlocked } from "@/lib/admin/actions/operations";
import { unwrap } from "@/lib/admin/errors";
import { formatAmount, formatDate, formatDateTime, licenseState } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { contactsById } from "@/lib/admin/queries";
import { IDLE_RESULT } from "@/lib/admin/result";
import { isUuid } from "@/lib/admin/text";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { home, supabase, user } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const customer = (await contactsById(supabase, [id])).get(id);
  if (!customer) notFound();

  const [profile, role, orders, tickets, licenses, invoices, addresses] = await Promise.all([
    supabase.from("profiles").select("blocked_reason, blocked_at").eq("id", id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", id).maybeSingle(),
    supabase
      .from("orders")
      .select("id, order_number, status, agreed_amount, currency, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("support_tickets")
      .select("id, ticket_number, subject, status, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("licenses")
      .select("id, product_name, vendor, expires_on, status")
      .eq("user_id", id)
      .order("expires_on"),
    supabase
      .from("invoices")
      .select("id, invoice_number, status, amount, currency, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("addresses")
      .select("id, label, full_name, phone, line1, line2, city, is_default")
      .eq("user_id", id)
      .order("is_default", { ascending: false }),
  ]);
  const blockedInfo = unwrap(profile);
  const isAdmin = unwrap(role)?.role === "admin" || id === user.id;
  const name = customer.full_name || customer.email;

  return (
    <>
      <PageHeader
        title={name}
        description={`Joined ${formatDateTime(customer.created_at)}`}
        back={{ href: `${home}/customers`, label: "Customers" }}
      >
        <Badge tone={customer.blocked ? "bad" : "good"}>
          {customer.blocked ? "Blocked" : "Active"}
        </Badge>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Contact">
          <dl className="space-y-1.5 text-sm">
            {[
              ["Email", customer.email],
              ["Phone", customer.phone || "—"],
              ["Company", customer.company || "—"],
              ["Last sign-in", formatDateTime(customer.last_sign_in_at)],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="text-right font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4">
            <ContactButtons
              phone={customer.phone}
              email={customer.email}
              subject="AI Power Enterprises"
              message={`Assalam o Alaikum ${name}, this is AI Power Enterprises.`}
            />
          </div>
        </Panel>

        <Panel title="Account access">
          {isAdmin ? (
            <p className="text-sm text-muted-foreground">
              This is an administrator account. It cannot be blocked here.
            </p>
          ) : customer.blocked ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Blocked {formatDateTime(blockedInfo?.blocked_at)}. They cannot sign in, and cannot
                read or change anything.
                {blockedInfo?.blocked_reason ? ` Reason: ${blockedInfo.blocked_reason}` : ""}
              </p>
              <ConfirmButton
                action={setCustomerBlocked.bind(null, id, false, IDLE_RESULT)}
                title="Unblock this account?"
                description="They can sign in again and see their orders and tickets."
                confirmLabel="Unblock"
                className="h-10 rounded-xl"
              >
                Unblock account
              </ConfirmButton>
            </div>
          ) : (
            <ActionForm action={setCustomerBlocked.bind(null, id, true)} className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Blocking stops sign-in and closes their data at once. Nothing is deleted.
              </p>
              <input
                name="reason"
                maxLength={500}
                placeholder="Reason (for your records)"
                aria-label="Reason for blocking"
                className={inputClass}
              />
              <SubmitButton variant="destructive">Block account</SubmitButton>
            </ActionForm>
          )}
        </Panel>
      </div>

      <Panel title="Addresses">
        {(unwrap(addresses) ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No addresses.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {unwrap(addresses)!.map((address) => (
              <li key={address.id} className="rounded-xl border border-border/60 p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {address.label || "Address"}
                  {address.is_default && <Badge tone="info">Default</Badge>}
                </p>
                <p className="break-words text-muted-foreground">
                  {address.full_name} · {address.phone}
                  <br />
                  {[address.line1, address.line2, address.city].filter(Boolean).join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Orders">
        {(unwrap(orders) ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders.</p>
        ) : (
          <Table head={["Order", "Status", "Agreed amount", "Placed"]}>
            {unwrap(orders)!.map((order) => (
              <tr key={order.id}>
                <Cell>
                  <RowLink href={`${home}/orders/${order.id}`}>{order.order_number}</RowLink>
                </Cell>
                <Cell>
                  <StatusBadge value={order.status} />
                </Cell>
                <Cell>{formatAmount(order.agreed_amount, order.currency)}</Cell>
                <Cell>{formatDateTime(order.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Tickets">
        {(unwrap(tickets) ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No tickets.</p>
        ) : (
          <Table head={["Ticket", "Subject", "Status", "Opened"]}>
            {unwrap(tickets)!.map((ticket) => (
              <tr key={ticket.id}>
                <Cell>
                  <RowLink href={`${home}/tickets/${ticket.id}`}>{ticket.ticket_number}</RowLink>
                </Cell>
                <Cell>{ticket.subject}</Cell>
                <Cell>
                  <StatusBadge value={ticket.status} />
                </Cell>
                <Cell>{formatDateTime(ticket.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Invoices">
        {(unwrap(invoices) ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No invoices.</p>
        ) : (
          <Table head={["Invoice", "Status", "Amount", "Created"]}>
            {unwrap(invoices)!.map((invoice) => (
              <tr key={invoice.id}>
                <Cell>
                  <RowLink href={`${home}/invoices/${invoice.id}`}>
                    {invoice.invoice_number}
                  </RowLink>
                </Cell>
                <Cell>
                  <StatusBadge value={invoice.status} />
                </Cell>
                <Cell>{formatAmount(invoice.amount, invoice.currency)}</Cell>
                <Cell>{formatDateTime(invoice.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel
        title="Licenses"
        action={
          <Button asChild size="sm" variant="outline" className="rounded-lg">
            <Link href={`${home}/licenses/new?customer=${id}`} prefetch={false}>
              <Plus aria-hidden="true" /> Add license
            </Link>
          </Button>
        }
      >
        {(unwrap(licenses) ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No licenses.</p>
        ) : (
          <Table head={["Product", "Vendor", "Expires", "State"]}>
            {unwrap(licenses)!.map((license) => (
              <tr key={license.id}>
                <Cell>
                  <RowLink href={`${home}/licenses/${license.id}`}>{license.product_name}</RowLink>
                </Cell>
                <Cell>{license.vendor || "—"}</Cell>
                <Cell>{formatDate(license.expires_on)}</Cell>
                <Cell>
                  <StatusBadge value={licenseState(license.status, license.expires_on)} />
                </Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}
