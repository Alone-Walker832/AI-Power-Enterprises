import {
  Badge,
  Cell,
  EmptyState,
  FilterBar,
  PageHeader,
  PAGE_SIZE,
  Pagination,
  Panel,
  RowLink,
  Table,
} from "@/components/admin/ui";
import { unwrap } from "@/lib/admin/errors";
import { formatDateTime } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { readQuery, type SearchParams } from "@/lib/admin/queries";
import { pageNumber } from "@/lib/admin/text";

interface Customer {
  id: string;
  email: string;
  full_name: string | null;
  company: string | null;
  phone: string | null;
  blocked: boolean;
  created_at: string;
  orders_count: number;
  total: number;
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/customers`;
  const access = query["access"];

  const rows = (unwrap(
    await supabase.rpc("admin_list_customers", {
      p_search: (query["q"] ?? "").trim().slice(0, 100) || null,
      p_blocked: access === "blocked" ? true : access === "open" ? false : null,
      p_limit: PAGE_SIZE,
      p_offset: (page - 1) * PAGE_SIZE,
    }),
  ) ?? []) as Customer[];
  // The total travels with each row; a page past the end has none.
  const total = rows[0]?.total ?? 0;

  return (
    <>
      <PageHeader title="Customers" description="Accounts created on the website." />
      <FilterBar
        action={base}
        values={query}
        search="Name, email, company, phone"
        filters={[
          {
            name: "access",
            label: "Access",
            options: [
              { value: "open", label: "Active" },
              { value: "blocked", label: "Blocked" },
            ],
          },
        ]}
      />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="No customers found" />
        ) : (
          <Table head={["Customer", "Company", "Phone", "Orders", "Access", "Joined"]}>
            {rows.map((customer) => (
              <tr key={customer.id} className="hover:bg-muted/40">
                <Cell>
                  <RowLink href={`${base}/${customer.id}`}>
                    {customer.full_name || customer.email}
                  </RowLink>
                  <span className="block text-xs break-all text-muted-foreground">
                    {customer.email}
                  </span>
                </Cell>
                <Cell>{customer.company || "—"}</Cell>
                <Cell>{customer.phone || "—"}</Cell>
                <Cell>{customer.orders_count}</Cell>
                <Cell>
                  <Badge tone={customer.blocked ? "bad" : "good"}>
                    {customer.blocked ? "Blocked" : "Active"}
                  </Badge>
                </Cell>
                <Cell>{formatDateTime(customer.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
        <Pagination action={base} values={query} page={page} total={total} />
      </Panel>
    </>
  );
}
