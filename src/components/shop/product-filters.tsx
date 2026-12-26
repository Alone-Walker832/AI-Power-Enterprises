import { Search, SlidersHorizontal } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PRODUCT_SORTS, type CategoryRef, type ProductQuery } from "@/lib/public-map";

const CONTROL =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary";

/**
 * A plain GET form: it works without scripts and every result has its own address. On a phone the
 * category and order are behind a "Filters" switch.
 */
export function ProductFilters({
  query,
  categories,
}: {
  query: ProductQuery;
  categories: (CategoryRef & { count: number })[];
}) {
  const filtered = Boolean(query.q || query.category || query.sort !== "featured");
  return (
    <Form
      action="/products"
      // New values after "Clear" or back and forward.
      key={JSON.stringify(query)}
      role="search"
      className="rounded-2xl border border-border/70 bg-card p-3 shadow-sm sm:p-4"
    >
      <input
        type="checkbox"
        id="product-filters"
        className="peer sr-only md:hidden"
        defaultChecked={Boolean(query.category)}
      />
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            maxLength={100}
            placeholder="Name, brand or SKU"
            aria-label="Search products"
            className={`${CONTROL} pl-9`}
          />
        </div>
        <Button type="submit" className="h-11 rounded-xl px-5">
          Search
        </Button>
      </div>
      <label
        htmlFor="product-filters"
        className="mt-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-input text-sm font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-primary md:hidden"
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" /> Filters and order
      </label>
      <div className="mt-3 hidden flex-col gap-3 peer-checked:flex md:flex md:flex-row md:items-end">
        <label className="flex-1 text-xs font-semibold text-muted-foreground">
          Category
          <select name="category" defaultValue={query.category} className={`${CONTROL} mt-1`}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.name} ({category.count})
              </option>
            ))}
          </select>
        </label>
        <label className="flex-1 text-xs font-semibold text-muted-foreground">
          Order by
          <select name="sort" defaultValue={query.sort} className={`${CONTROL} mt-1`}>
            {PRODUCT_SORTS.map((sort) => (
              <option key={sort.value} value={sort.value}>
                {sort.label}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline" className="h-11 rounded-xl px-5">
          Apply
        </Button>
        {filtered && (
          <Button asChild variant="ghost" className="h-11 rounded-xl">
            <Link href="/products">Clear</Link>
          </Button>
        )}
      </div>
    </Form>
  );
}
