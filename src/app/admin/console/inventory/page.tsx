import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { inputClass } from "@/components/admin/input-class";
import {
  Cell,
  EmptyState,
  PageHeader,
  PAGE_SIZE,
  Pagination,
  Panel,
  RowLink,
  StockBadge,
  Table,
} from "@/components/admin/ui";
import { adjustStock } from "@/lib/admin/actions/operations";
import { unwrap } from "@/lib/admin/errors";
import { formatDateTime, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { readQuery, type SearchParams } from "@/lib/admin/queries";
import { pageNumber } from "@/lib/admin/text";
import { cn } from "@/lib/utils";

interface Item {
  type: "product" | "server";
  id: string;
  name: string;
  stock: number | null;
}

const VIEWS = [
  { value: "low", label: "Below 5" },
  { value: "unknown", label: "Not counted" },
];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const { home, supabase } = await requireAdmin();
  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/inventory`;
  const view = query["view"] === "unknown" ? "unknown" : "low";

  const read = async (table: "products" | "servers", nameColumn: "name" | "model") => {
    let request = supabase.from(table).select(`id, ${nameColumn}, stock`).neq("status", "archived");
    request = view === "low" ? request.lt("stock", 5) : request.is("stock", null);
    const rows = unwrap(await request.order(nameColumn).limit(1000)) as unknown as Record<
      string,
      unknown
    >[];
    const type = table === "products" ? "product" : "server";
    return rows.map((row): Item => ({
      type,
      id: row["id"] as string,
      name: row[nameColumn] as string,
      stock: row["stock"] as number | null,
    }));
  };
  const items = [...(await read("products", "name")), ...(await read("servers", "model"))].sort(
    (a, b) => (a.stock ?? 0) - (b.stock ?? 0) || a.name.localeCompare(b.name),
  );
  const shown = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const movements = unwrap(
    await supabase
      .from("stock_movements")
      .select("id, delta, reason, note, created_at, products(name), servers(model)")
      .order("created_at", { ascending: false })
      .limit(20),
  ) as unknown as {
    id: string;
    delta: number;
    reason: string;
    note: string | null;
    created_at: string;
    products: { name: string } | null;
    servers: { model: string } | null;
  }[];

  return (
    <>
      <PageHeader
        title="Inventory alerts"
        description="Items with little or no counted stock. Every change is recorded with its reason."
      />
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
        {shown.length === 0 ? (
          <EmptyState title={view === "low" ? "No item is below 5" : "Every item is counted"} />
        ) : (
          <ul className="divide-y divide-border/60">
            {shown.map((item) => (
              <li key={`${item.type}-${item.id}`} className="py-4 first:pt-0 last:pb-0">
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <RowLink href={`${home}/${item.type}s/${item.id}`}>{item.name}</RowLink>
                  <span className="text-xs text-muted-foreground">{label(item.type)}</span>
                  <StockBadge stock={item.stock} />
                </div>
                <ActionForm
                  action={adjustStock.bind(null, item.type, item.id)}
                  className="grid gap-2 sm:grid-cols-[10rem_7rem_9rem_minmax(0,1fr)_auto]"
                  resetOnSuccess
                >
                  <select
                    name="mode"
                    aria-label={`Kind of change for ${item.name}`}
                    className={inputClass}
                  >
                    <option value="delta">Add or remove</option>
                    <option value="set">Set exact count</option>
                  </select>
                  <input
                    name="amount"
                    inputMode="numeric"
                    placeholder="5 or -1"
                    aria-label={`Quantity for ${item.name}`}
                    className={inputClass}
                  />
                  <select
                    name="reason"
                    aria-label={`Reason for ${item.name}`}
                    className={inputClass}
                  >
                    {["purchase", "sale", "return", "adjustment", "reservation", "release"].map(
                      (reason) => (
                        <option key={reason} value={reason}>
                          {label(reason)}
                        </option>
                      ),
                    )}
                  </select>
                  <input
                    name="note"
                    maxLength={500}
                    placeholder="Note (required)"
                    aria-label={`Note for ${item.name}`}
                    className={inputClass}
                  />
                  <SubmitButton>Save</SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
        <Pagination action={base} values={{ view }} page={page} total={items.length} />
      </Panel>

      <Panel title="Latest stock changes">
        {movements.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
        ) : (
          <Table head={["When", "Item", "Change", "Reason", "Note"]}>
            {movements.map((movement) => (
              <tr key={movement.id}>
                <Cell>{formatDateTime(movement.created_at)}</Cell>
                <Cell>{movement.products?.name ?? movement.servers?.model ?? "—"}</Cell>
                <Cell className="font-semibold">
                  {movement.delta > 0 ? `+${movement.delta}` : movement.delta}
                </Cell>
                <Cell>{label(movement.reason)}</Cell>
                <Cell>{movement.note || "—"}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}
