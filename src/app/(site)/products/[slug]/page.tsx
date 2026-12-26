import { Package } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/content/page-hero";
import { ServerGallery } from "@/components/servers/server-gallery";
import { JsonLd } from "@/components/shared/json-ld";
import { ProductActions } from "@/components/shop/product-actions";
import { ProductCard } from "@/components/shop/product-card";
import { QuoteButton } from "@/components/shop/quote-button";
import { StockBadge } from "@/components/shop/stock-badge";
import { breadcrumbSchema, company, siteConfig } from "@/data/companyData";
import { getProduct, getProducts, type Product, getContact } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { PriceNotice } from "@/components/marketing/price-notice";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProducts()).map((product) => ({ slug: product.slug }));
}

const describe = (product: Product) =>
  product.seoDescription ||
  product.summary ||
  `${product.name} from ${company.name}. Ask for availability and a quotation.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found | AI Power Enterprises" };

  const metadata = pageMetadata({
    path: `/products/${product.slug}`,
    title: product.seoTitle || `${product.name} | AI Power Enterprises`,
    description: describe(product).slice(0, 170),
    imageAlt: `${product.name} — AI Power Enterprises`,
  });
  const image = product.gallery[0];
  if (image)
    metadata.openGraph = { ...metadata.openGraph, images: [{ url: image.src, alt: image.alt }] };
  return metadata;
}

export default async function Page({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const path = `/products/${product.slug}`;
  const trail = [
    { name: "Home", url: "/" },
    { name: "Products", url: "/products" },
    { name: product.name, url: path },
  ];
  const related = product.category
    ? (await getProducts())
        .filter((p) => p.id !== product.id && p.category?.slug === product.category?.slug)
        .slice(0, 4)
    : [];
  const facts = [
    ["Brand", product.brand],
    ["Category", product.category?.name],
    ["Condition", product.condition],
    ["SKU", product.sku],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  const contact = await getContact();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(trail),
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: describe(product),
            url: `${siteConfig.url}${path}`,
            ...(product.sku && { sku: product.sku }),
            ...(product.brand && { brand: { "@type": "Brand", name: product.brand } }),
            ...(product.category && { category: product.category.name }),
            ...(product.gallery.length && { image: product.gallery.map((image) => image.src) }),
            // No "offers": the site shows no prices.
          },
        ]}
      />
      <section className="hero-surface border-b border-hero-border">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Breadcrumbs trail={trail} />
          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,28rem)_1fr] lg:gap-12">
            <div className="flex justify-center lg:justify-start">
              {product.gallery.length ? (
                <ServerGallery images={product.gallery} />
              ) : (
                <div className="flex aspect-[4/3] w-full max-w-md items-center justify-center rounded-2xl border border-hero-border bg-hero-foreground/5">
                  <Package className="size-16 text-hero-muted/60" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="min-w-0 space-y-5">
              <div>
                {product.brand && <p className="text-sm text-hero-muted">{product.brand}</p>}
                <h1 className="mt-1 font-display text-3xl font-bold text-balance text-hero-foreground sm:text-4xl">
                  {product.name}
                </h1>
                {product.summary && (
                  <p className="mt-3 max-w-2xl text-pretty text-hero-muted">{product.summary}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StockBadge stock={product.stock} />
                <span className="text-sm font-semibold text-hero-accent">Price on request</span>
              </div>
              <ProductActions productId={product.id} path={path} stock={product.stock} />
              {product.stock === 0 && (
                <QuoteButton name={product.name} path={path} className="h-12 rounded-xl px-6" />
              )}
              <PriceNotice
                kind={product.stock === 0 ? "quote" : "item"}
                contact={contact}
                about={product.name}
                className="max-w-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {(product.description || product.specs.length > 0 || facts.length > 0) && (
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-8 lg:py-14">
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="font-display text-xl font-bold">
              About this product
            </h2>
            <div className="mt-3 max-w-prose text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {product.description || product.summary || "Ask us for full details."}
            </div>
          </section>
          <section aria-labelledby="specs-heading">
            <h2 id="specs-heading" className="font-display text-xl font-bold">
              Specifications
            </h2>
            <dl className="mt-3 overflow-hidden rounded-2xl border border-border/70 bg-card">
              {[...facts.map(([label, value]) => ({ label, value })), ...product.specs].map(
                (spec, index) => (
                  <div
                    key={`${spec.label}-${index}`}
                    className="grid grid-cols-[2fr_3fr] gap-3 border-b border-border/60 px-4 py-3 text-sm last:border-0"
                  >
                    <dt className="font-semibold">{spec.label}</dt>
                    <dd className="break-words text-muted-foreground">{spec.value}</dd>
                  </div>
                ),
              )}
            </dl>
          </section>
        </div>
      )}

      {related.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="border-t border-border bg-card/30 py-10 lg:py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 id="related-heading" className="font-display text-xl font-bold">
              Related products
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} heading="h3" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
