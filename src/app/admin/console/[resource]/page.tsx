import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { Flash } from "@/components/admin/flash";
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
  StockBadge,
  Table,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import {
  isPastTheEnd,
  listResult,
  loadOptions,
  readQuery,
  type SearchParams,
} from "@/lib/admin/queries";
import { getResource, type Column } from "@/lib/admin/resources";
import { isUuid, pageNumber, searchFilter } from "@/lib/admin/text";
import { SERVER_SOURCE_KEY, SERVER_SOURCES } from "@/lib/settings";

type Row = Record<string, unknown>;

function Value({ row, column, href }: { row: Row; column: Column; href: string }) {
  const value = row[column.key];
  switch (column.kind) {
    case "title":
      return <RowLink href={href}>{String(value)}</RowLink>;
    case "status":
      return <StatusBadge value={String(value)} />;
    case "stock":
      return <StockBadge stock={value as number | null} />;
    case "yesno":
      return value ? "Yes" : "—";
    case "date":
      return formatDate(value as string | null);
    case "datetime":
      return formatDateTime(value as string | null);
    default:
      if (value === null || value === undefined || value === "") return "—";
      return column.key === "kind" || column.key === "brand" ? label(String(value)) : String(value);
  }
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: SearchParams;
}) {
  const { home, supabase } = await requireAdmin();
  const resource = getResource((await params).resource);
  if (!resource) notFound();
  if (resource.listPath) redirect(`${home}/${resource.listPath}`);

  const query = await readQuery(searchParams);
  const page = pageNumber(query["page"]);
  const base = `${home}/${resource.key}`;

  const filters = await Promise.all(
    resource.filters.map(async (filter) => ({
      ...filter,
      options: filter.source ? await loadOptions(supabase, filter.source) : filter.options!,
    })),
  );

  let request = supabase.from(resource.table).select(resource.select, { count: "exact" });
  if (resource.key === "sections") request = request.eq("pages.slug", "/");
  const search = searchFilter(resource.search, query["q"] ?? "");
  if (search) request = request.or(search);
  for (const filter of filters) {
    const value = query[filter.name];
    const known = filter.source ? isUuid(value) : filter.options.some((o) => o.value === value);
    if (value && known) request = request.eq(filter.column, value);
  }
  for (const { column, ascending } of resource.order)
    request = request.order(column, { ascending });
  const result = await request.order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (isPastTheEnd(result.error)) redirect(base);
  const { rows, total } = listResult(result as unknown as Parameters<typeof listResult<Row>>[0]);

  let note = null;
  if (resource.key === "servers") {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", SERVER_SOURCE_KEY)
      .maybeSingle();
    const source = SERVER_SOURCES.find((s) => s.value === (data?.value ?? "builtin"));
    note = (
      <p className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
        Website server pages show: <strong>{source?.label}</strong>.{" "}
        <Link
          href={`${home}/settings`}
          prefetch={false}
          className="font-semibold text-primary underline"
        >
          Change in Settings
        </Link>{" "}
        (the built-in models can be imported there too).
      </p>
    );
  }

  const filtered = Object.entries(query).some(
    ([key, v]) => v && key !== "page" && key !== "notice",
  );

  return (
    <>
      <Flash notice={query["notice"]} />
      <PageHeader title={resource.plural} description={resource.description}>
        <Button asChild className="h-10 rounded-xl">
          <Link href={`${base}/new`} prefetch={false}>
            <Plus aria-hidden="true" /> New {resource.singular.toLowerCase()}
          </Link>
        </Button>
      </PageHeader>
      {note}
      <FilterBar
        action={base}
        values={{ ...query, notice: undefined }}
        search={`Search ${resource.plural.toLowerCase()}`}
        filters={filters}
      />
      <Panel>
        {rows.length === 0 ? (
          <EmptyState
            title={filtered ? "Nothing matches" : `No ${resource.plural.toLowerCase()} yet`}
          >
            {filtered
              ? "Try other words or clear the filters."
              : `Use “New ${resource.singular.toLowerCase()}” to add the first one.`}
          </EmptyState>
        ) : (
          <Table head={resource.columns.map((column) => column.label)}>
            {rows.map((row) => (
              <tr key={String(row["id"])} className="hover:bg-muted/40">
                {resource.columns.map((column) => (
                  <Cell key={column.key}>
                    <Value row={row} column={column} href={`${base}/${String(row["id"])}`} />
                  </Cell>
                ))}
              </tr>
            ))}
          </Table>
        )}
        <Pagination
          action={base}
          values={{ ...query, notice: undefined }}
          page={page}
          total={total}
        />
      </Panel>
    </>
  );
}
