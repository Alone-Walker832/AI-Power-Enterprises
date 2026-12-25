import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PostCard } from "@/components/blog/post-card";
import { ProductCard } from "@/components/shop/product-card";
import { Button } from "@/components/ui/button";
import type { PostSummary } from "@/lib/public-data";
import type { Contact, ProductSummary } from "@/lib/public-map";

export type HomeDatabase = {
  products: ProductSummary[];
  services: { title: string; summary: string; link: string }[];
  posts: PostSummary[];
  contact: Contact;
};

function Section({
  id,
  title,
  more,
  children,
}: {
  id: string;
  title: string;
  more: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <h2 id={id} className="font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
          {title}
        </h2>
        <Button asChild variant="outline" className="h-11 rounded-xl px-5">
          <Link href={more.href}>
            {more.label} <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      {children}
    </section>
  );
}

export function FeaturedProducts({ products }: { products: ProductSummary[] }) {
  if (!products.length) return null;
  return (
    <Section
      id="featured-products"
      title="Featured products"
      more={{ href: "/products", label: "All products" }}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} heading="h3" />
        ))}
      </div>
    </Section>
  );
}

export function LatestPosts({ posts }: { posts: PostSummary[] }) {
  if (!posts.length) return null;
  return (
    <Section
      id="latest-posts"
      title="From our blog"
      more={{ href: "/blog", label: "All articles" }}
    >
      <div className="grid gap-5 md:grid-cols-3">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} heading="h3" />
        ))}
      </div>
    </Section>
  );
}

export function ContactPreview({ contact }: { contact: Contact }) {
  const lines = [
    { icon: Phone, label: "Phone", value: contact.phone, href: contact.telHref },
    { icon: Mail, label: "Sales", value: contact.emailSales, href: `mailto:${contact.emailSales}` },
    { icon: MapPin, label: "Head Office", value: contact.address },
    { icon: Clock, label: "Office hours", value: contact.hours },
  ];
  return (
    <Section
      id="home-contact"
      title="Talk to us"
      more={{ href: "/contact", label: "Contact page" }}
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {lines.map(({ icon: Icon, label, value, href }) => (
          <li key={label} className="rounded-2xl border border-border/70 bg-card p-5">
            <Icon className="size-5 text-primary" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold">{label}</p>
            {href ? (
              <a href={href} className="mt-1 block text-sm break-words hover:text-primary">
                {value}
              </a>
            ) : (
              <p className="mt-1 text-sm break-words text-muted-foreground">{value}</p>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
