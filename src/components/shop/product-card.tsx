import { Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ProductSummary } from "@/lib/public-map";
import { CardCartButton } from "./card-cart-button";
import { QuoteButton } from "./quote-button";
import { StockBadge } from "./stock-badge";

export function ProductCard({
  product,
  heading: Heading = "h2",
}: {
  product: ProductSummary;
  heading?: "h2" | "h3";
}) {
  return (
    <article className="card-lift group relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card">
      <div className="relative aspect-[4/3] bg-gradient-to-br from-muted to-accent/40">
        {product.image ? (
          <Image
            src={product.image.src}
            alt={product.image.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
            className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <Package
            className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/50"
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-muted-foreground">
          {[product.brand, product.category?.name].filter(Boolean).join(" / ")}
        </p>
        <Heading className="font-display text-base leading-snug font-bold text-balance">
          {/* The whole card is the link. */}
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 group-hover:text-primary"
          >
            {product.name}
          </Link>
        </Heading>
        {product.summary && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{product.summary}</p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <StockBadge stock={product.stock} />
          <span className="text-xs font-semibold text-primary">Price on request</span>
        </div>
        {/* Above the stretched link, so the button is pressed and not the card. */}
        <div className="relative z-10 pt-1">
          {product.stock === 0 ? (
            <QuoteButton
              name={product.name}
              path={`/products/${product.slug}`}
              variant="outline"
              className="h-11 w-full rounded-xl px-2 text-xs"
            />
          ) : (
            <CardCartButton productId={product.id} path={`/products/${product.slug}`} />
          )}
        </div>
      </div>
    </article>
  );
}
