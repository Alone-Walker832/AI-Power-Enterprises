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
import { formatDateTime, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { isPastTheEnd, listResult, readQuery, type SearchParams } from "@/lib/admin/queries";
import { pageNumber, searchFilter } from "@/lib/admin/text";

const STATUSES = ["new", "in_progress", "closed", "spam"];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/enquiries`;
  const status = query["status"];

  let request = supabase
    .from("contact_requests")
    .select("id, name, company, email, priority, status, created_at", { count: "exact" });
  if (status && STATUSES.includes(status)) request = request.eq("status", status);
  const search = searchFilter(["name", "company", "email", "phone"], query["q"] ?? "");
  if (search) request = request.or(search);

  const result = await request
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (isPastTheEnd(result.error)) redirect(base);
  const { rows, total } = listResult(result);

  return (
    <>
      <PageHeader title="Enquiries" description="Messages sent through the website forms." />
      <FilterBar
        action={base}
        values={query}
        search="Name, company, email, phone"
        filters={[
          {
            name: "status",
            label: "Status",
            options: STATUSES.map((value) => ({ value, label: label(value) })),
          },
        ]}
      />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="No enquiries found" />
        ) : (
          <Table head={["Name", "Company", "Priority", "Status", "Received"]}>
            {rows.map((enquiry) => (
              <tr key={enquiry.id} className="hover:bg-muted/40">
                <Cell>
                  <RowLink href={`${base}/${enquiry.id}`}>{enquiry.name}</RowLink>
                  <span className="block text-xs break-all text-muted-foreground">
                    {enquiry.email}
                  </span>
                </Cell>
                <Cell>{enquiry.company}</Cell>
                <Cell>{enquiry.priority}</Cell>
                <Cell>
                  <StatusBadge value={enquiry.status} />
                </Cell>
                <Cell>{formatDateTime(enquiry.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
        <Pagination action={base} values={query} page={page} total={total} />
      </Panel>
    </>
  );
}
