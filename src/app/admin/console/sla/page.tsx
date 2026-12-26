import Link from "next/link";
import { redirect } from "next/navigation";
import { BellRing, Plus } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ContactButtons } from "@/components/admin/contact-buttons";
import { Flash } from "@/components/admin/flash";
import {
  Cell,
  EmptyState,
  PageHeader,
  PAGE_SIZE,
  Pagination,
  Panel,
  RowLink,
  StatusBadge,
  Table,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { sendExpiryReminders } from "@/lib/admin/actions/support";
import { addDays, formatDate, licenseState, today } from "@/lib/admin/format";
import { renewalMessage } from "@/lib/dashboard/shared";
import { requireAdmin } from "@/lib/admin/guard";
import {
  contactName,
  contactsById,
  isPastTheEnd,
  listResult,
  readQuery,
  type SearchParams,
} from "@/lib/admin/queries";
import { pageNumber } from "@/lib/admin/text";
import { cn } from "@/lib/utils";

const VIEWS = [
  { value: "expiring", label: "Expiring in 7 days" },
  { value: "expired", label: "Expired" },
  { value: "all", label: "All licenses" },
];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/sla`;
  const view = VIEWS.some((v) => v.value === query["view"]) ? query["view"]! : "expiring";
  const day = today();

  let request = supabase
    .from("licenses")
    .select(
      "id, user_id, product_name, vendor, seats, expires_on, status, order_id, orders(order_number)",
      {
        count: "exact",
      },
    );
  if (view === "expiring") {
    request = request
      .neq("status", "revoked")
      .gte("expires_on", day)
      .lte("expires_on", addDays(day, 7));
  }
  if (view === "expired") request = request.neq("status", "revoked").lt("expires_on", day);

  const result = await request
    .order("expires_on", { ascending: view !== "expired", nullsFirst: false })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (isPastTheEnd(result.error)) redirect(base);
  const { rows, total } = listResult(result);
  const people = await contactsById(
    supabase,
    rows.map((license) => license.user_id),
  );

  return (
    <>
      <Flash notice={query["notice"]} />
      <PageHeader
        title="SLA expiry"
        description="Licenses and support entitlements by expiry date."
      >
        <ConfirmButton
          action={sendExpiryReminders.bind(null, null)}
          title="Send expiry reminders?"
          description="Every customer with a license ending within 7 days gets an in-app notification, once in 24 hours at most. No email or message is sent."
          confirmLabel="Send reminders"
          variant="outline"
          className="h-10 rounded-xl"
        >
          <BellRing aria-hidden="true" /> Send expiry reminders
        </ConfirmButton>
        <Button asChild className="h-10 rounded-xl">
          <Link href={`${home}/licenses/new`} prefetch={false}>
            <Plus aria-hidden="true" /> New license
          </Link>
        </Button>
      </PageHeader>
      <nav aria-label="Views" className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <Link
            key={v.value}
            href={`${base}?view=${v.value}`}
            prefetch={false}
            aria-current={v.value === view ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold",
              v.value === view
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="Nothing here">
            {view === "all"
              ? "Add a license for a customer to track it."
              : "No license needs attention."}
          </EmptyState>
        ) : (
          <Table head={["Product", "Customer", "Order", "Expires", "State", "Contact client"]}>
            {rows.map((license) => {
              const contact = people.get(license.user_id);
              const name = contactName(contact);
              const state = licenseState(license.status, license.expires_on, day);
              return (
                <tr key={license.id}>
                  <Cell>
                    <RowLink href={`${home}/licenses/${license.id}`}>
                      {license.product_name}
                    </RowLink>
                    {license.vendor && (
                      <span className="block text-xs text-muted-foreground">{license.vendor}</span>
                    )}
                  </Cell>
                  <Cell>
                    <RowLink href={`${home}/customers/${license.user_id}`}>{name}</RowLink>
                  </Cell>
                  <Cell>
                    {license.order_id ? (
                      <RowLink href={`${home}/orders/${license.order_id}`}>
                        {(license.orders as unknown as { order_number: string } | null)
                          ?.order_number ?? "Order"}
                      </RowLink>
                    ) : (
                      "—"
                    )}
                  </Cell>
                  <Cell>{formatDate(license.expires_on)}</Cell>
                  <Cell>
                    <StatusBadge value={state} />
                  </Cell>
                  <Cell>
                    <ContactButtons
                      phone={contact?.phone}
                      email={contact?.email}
                      subject={`Renewal: ${license.product_name}`}
                      message={renewalMessage(
                        name,
                        license.product_name,
                        state,
                        license.expires_on ? formatDate(license.expires_on) : null,
                      )}
                    />
                    {(state === "expiring" || state === "expired") && (
                      <ConfirmButton
                        action={sendExpiryReminders.bind(null, license.id)}
                        title="Send an in-app reminder?"
                        description="The customer sees it under Notifications in their account. No email or message is sent."
                        confirmLabel="Send reminder"
                        variant="ghost"
                        size="sm"
                        className="mt-1 rounded-lg"
                      >
                        <BellRing aria-hidden="true" /> Remind
                      </ConfirmButton>
                    )}
                  </Cell>
                </tr>
              );
            })}
          </Table>
        )}
        <Pagination action={base} values={{ view }} page={page} total={total} />
      </Panel>
    </>
  );
}
