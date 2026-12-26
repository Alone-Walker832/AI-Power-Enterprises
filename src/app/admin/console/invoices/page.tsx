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
import { formatAmount, formatDateTime, label } from "@/lib/admin/format";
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

const STATUSES = ["draft", "issued", "paid", "void"];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/invoices`;
  const { status, customer } = query;

  let request = supabase
    .from("invoices")
    .select("id, invoice_number, user_id, amount, currency, status, created_at", {
      count: "exact",
    });
  if (status && STATUSES.includes(status)) request = request.eq("status", status);
  if (isUuid(customer)) request = request.eq("user_id", customer);
  const search = searchFilter(["invoice_number"], query["q"] ?? "");
  if (search) request = request.or(search);

  const result = await request
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (isPastTheEnd(result.error)) redirect(base);
  const { rows, total } = listResult(result);
  const [people, customers] = await Promise.all([
    contactsById(
      supabase,
      rows.map((invoice) => invoice.user_id),
    ),
    loadOptions(supabase, "customers"),
  ]);

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Created from an order once its agreed amount is recorded."
      />
      <FilterBar
        action={base}
        values={query}
        search="Invoice number"
        filters={[
          {
            name: "status",
            label: "Status",
            options: STATUSES.map((value) => ({ value, label: label(value) })),
          },
          { name: "customer", label: "Customer", options: customers },
        ]}
      />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="No invoices found">
            Open an order with an agreed amount and create one there.
          </EmptyState>
        ) : (
          <Table head={["Invoice", "Customer", "Amount", "Status", "Created"]}>
            {rows.map((invoice) => (
              <tr key={invoice.id} className="hover:bg-muted/40">
                <Cell>
                  <RowLink href={`${base}/${invoice.id}`}>{invoice.invoice_number}</RowLink>
                </Cell>
                <Cell>{contactName(people.get(invoice.user_id))}</Cell>
                <Cell>{formatAmount(invoice.amount, invoice.currency)}</Cell>
                <Cell>
                  <StatusBadge value={invoice.status} />
                </Cell>
                <Cell>{formatDateTime(invoice.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
        <Pagination action={base} values={query} page={page} total={total} />
      </Panel>
    </>
  );
}
