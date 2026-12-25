import { redirect } from "next/navigation";
import { inputClass } from "@/components/admin/input-class";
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
import { addDays, dayStart, formatAmount, formatDateTime, isDay, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import {
  isOrderStatus,
  isPaymentMethod,
  ORDER_STATUSES,
  PAYMENT_METHODS,
} from "@/lib/admin/order-status";
import { isPastTheEnd, listResult, readQuery, type SearchParams } from "@/lib/admin/queries";
import { isUuid, pageNumber, searchFilter } from "@/lib/admin/text";

const choices = (values: readonly string[]) =>
  values.map((value) => ({ value, label: label(value) }));

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/orders`;
  const { status, method, from, to, customer } = query;

  let request = supabase
    .from("orders")
    .select(
      "id, order_number, contact_name, contact_phone, status, payment_method, agreed_amount, currency, created_at",
      { count: "exact" },
    );
  if (isOrderStatus(status)) request = request.eq("status", status);
  if (isPaymentMethod(method)) request = request.eq("payment_method", method);
  if (isDay(from)) request = request.gte("created_at", dayStart(from));
  if (isDay(to)) request = request.lt("created_at", dayStart(addDays(to, 1)));
  if (isUuid(customer)) request = request.eq("user_id", customer);
  const search = searchFilter(
    ["order_number", "contact_name", "contact_email", "contact_phone", "company"],
    query["q"] ?? "",
  );
  if (search) request = request.or(search);

  const result = await request
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (isPastTheEnd(result.error)) redirect(base);
  const { rows, total } = listResult(result);

  return (
    <>
      <PageHeader
        title="Orders"
        description="Requests from customers. Dates are in Pakistan time."
      />
      <FilterBar
        action={base}
        values={query}
        search="Order number, name, email, phone"
        filters={[
          { name: "status", label: "Status", options: choices(ORDER_STATUSES) },
          { name: "method", label: "Payment", options: choices(PAYMENT_METHODS) },
        ]}
      >
        {(["from", "to"] as const).map((name) => (
          <label key={name} className="text-xs text-muted-foreground">
            {name === "from" ? "From date" : "To date"}
            <input
              type="date"
              name={name}
              key={query[name] ?? ""}
              defaultValue={query[name] ?? ""}
              className={inputClass}
            />
          </label>
        ))}
        {isUuid(customer) && <input type="hidden" name="customer" value={customer} />}
      </FilterBar>
      {isUuid(customer) && (
        <p className="text-sm text-muted-foreground">Showing one customer’s orders.</p>
      )}
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="No orders found" />
        ) : (
          <Table head={["Order", "Customer", "Status", "Payment", "Agreed amount", "Placed"]}>
            {rows.map((order) => (
              <tr key={order.id} className="hover:bg-muted/40">
                <Cell>
                  <RowLink href={`${base}/${order.id}`}>{order.order_number}</RowLink>
                </Cell>
                <Cell>
                  {order.contact_name}
                  <span className="block text-xs text-muted-foreground">{order.contact_phone}</span>
                </Cell>
                <Cell>
                  <StatusBadge value={order.status} />
                </Cell>
                <Cell>{order.payment_method ? label(order.payment_method) : "—"}</Cell>
                <Cell>{formatAmount(order.agreed_amount, order.currency)}</Cell>
                <Cell>{formatDateTime(order.created_at)}</Cell>
              </tr>
            ))}
          </Table>
        )}
        <Pagination action={base} values={query} page={page} total={total} />
      </Panel>
    </>
  );
}
