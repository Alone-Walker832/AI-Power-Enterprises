import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/content/empty-state";
import { PageHero } from "@/components/content/page-hero";
import { JsonLd } from "@/components/shared/json-ld";
import { ProductCard } from "@/components/shop/product-card";
import { ProductFilters } from "@/components/shop/product-filters";
import { breadcrumbSchema } from "@/data/companyData";
import { getProducts } from "@/lib/public-data";
import { categoriesOf, filterProducts, productQuery } from "@/lib/public-map";
import { pageMetadata } from "@/lib/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TRAIL = [
  { name: "Home", url: "/" },
  { name: "Products", url: "/products" },
];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const metadata = pageMetadata({
    path: "/products",
    title: "IT Products in Pakistan | AI Power Enterprises",
    description:
      "Enterprise hardware and software from AI Power Enterprises. Check availability and ask for a quotation; prices are confirmed with you directly.",
    imageAlt: "Products — AI Power Enterprises",
  });
  const { q, category } = productQuery(await searchParams);
  // Search results are not pages of their own.
  if (q || category) metadata.robots = "noindex, follow";
  return metadata;
}

export default async function Page({ searchParams }: Props) {
  const query = productQuery(await searchParams);
  const products = await getProducts();
  const found = filterProducts(products, query);

  return (
    <>
      <JsonLd data={[breadcrumbSchema(TRAIL)]} />
      <PageHero
        trail={TRAIL}
        title="Products"
        text="Check availability and add what you need to your cart. We confirm the price with you before anything is ordered."
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {products.length === 0 ? (
          <EmptyState icon={PackageSearch} title="No products are listed yet">
            Our range is being added.{" "}
            <Link href="/contact#request" className="font-semibold text-primary underline">
              Tell us what you need
            </Link>{" "}
            and we will send a quotation.
          </EmptyState>
        ) : (
          <>
            <ProductFilters query={query} categories={categoriesOf(products)} />
            <p className="mt-4 mb-4 text-sm text-muted-foreground" role="status">
              {found.length} of {products.length} products
            </p>
            {found.length === 0 ? (
              <EmptyState icon={PackageSearch} title="Nothing matches">
                Try other words, or{" "}
                <Link href="/products" className="font-semibold text-primary underline">
                  clear the filters
                </Link>
                .
              </EmptyState>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {found.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
