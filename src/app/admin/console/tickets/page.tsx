import { redirect } from "next/navigation";
import {
  Cell,
  EmptyState,
  FilterBar,
  PageHeader,
  PAGE_SIZE,
  Pagination,
  Panel,
  RowLink,
  StatusBadge,
  Table,
} from "@/components/admin/ui";
import { inputClass } from "@/components/admin/input-class";
import { addDays, dayStart, formatDateTime, isDay, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import {
  contactName,
  contactsById,
  isPastTheEnd,
  listResult,
  loadOptions,
  readQuery,
  type SearchParams,
} from "@/lib/admin/queries";
import { isUuid, pageNumber, searchFilter } from "@/lib/admin/text";

const STATUSES = ["open", "in_progress", "waiting_customer", "resolved", "closed"];
const PRIORITIES = ["low", "normal", "high", "critical"];
const choices = (values: string[]) => values.map((value) => ({ value, label: label(value) }));

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/tickets`;
  const { status, priority, customer } = query;

  let request = supabase
    .from("support_tickets")
    .select("id, ticket_number, subject, priority, status, user_id, updated_at", {
      count: "exact",
    });
  if (status && STATUSES.includes(status)) request = request.eq("status", status);
  if (priority && PRIORITIES.includes(priority)) request = request.eq("priority", priority);
  if (isUuid(customer)) request = request.eq("user_id", customer);
  // Opening date, counted in Pakistan days.
  const from = isDay(query["from"]) ? query["from"] : "";
  const to = isDay(query["to"]) ? query["to"] : "";
  if (from) request = request.gte("created_at", dayStart(from));
  if (to) request = request.lt("created_at", dayStart(addDays(to, 1)));
  const search = searchFilter(["ticket_number", "subject"], query["q"] ?? "");
  if (search) request = request.or(search);

  const result = await request
    .order("updated_at", { ascending: false })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (isPastTheEnd(result.error)) redirect(base);
  const { rows, total } = listResult(result);
  const [people, customers] = await Promise.all([
    contactsById(
      supabase,
      rows.map((ticket) => ticket.user_id),
    ),
    loadOptions(supabase, "customers"),
  ]);

  return (
    <>
      <PageHeader title="Support tickets" description="Most recently changed first." />
      <FilterBar
        action={base}
        values={query}
        search="Ticket number or subject"
        filters={[
          { name: "status", label: "Status", options: choices(STATUSES) },
          { name: "priority", label: "Priority", options: choices(PRIORITIES) },
          { name: "customer", label: "Customer", options: customers },
        ]}
      >
        {[
          ["from", "Opened from", from],
          ["to", "Opened until", to],
        ].map(([name, text, value]) => (
          <label key={name} className="min-w-36 text-xs font-semibold text-muted-foreground">
            {text}
            <input
              type="date"
              name={name}
              key={value}
              defaultValue={value}
              className={inputClass}
            />
          </label>
        ))}
      </FilterBar>
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="No tickets found">
            Customers open tickets from their account.
          </EmptyState>
        ) : (
          <Table head={["Ticket", "Subject", "Customer", "Priority", "Status", "Changed"]}>
            {rows.map((ticket) => (
              <tr key={ticket.id} className="hover:bg-muted/40">
                <Cell>
                  <RowLink href={`${base}/${ticket.id}`}>{ticket.ticket_number}</RowLink>
                </Cell>
                <Cell>{ticket.subject}</Cell>
                <Cell>{contactName(people.get(ticket.user_id))}</Cell>
                <Cell>
                  <StatusBadge value={ticket.priority} />
                </Cell>
                <Cell>
                  <StatusBadge value={ticket.status} />
                </Cell>
                <Cell>{formatDateTime(ticket.updated_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
        <Pagination action={base} values={query} page={page} total={total} />
      </Panel>
    </>
  );
}
