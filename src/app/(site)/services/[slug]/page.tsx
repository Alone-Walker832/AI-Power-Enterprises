import { CheckCircle2, Clock } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/content/page-hero";
import { JsonLd } from "@/components/shared/json-ld";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, company, siteConfig } from "@/data/companyData";
import { getContact, getServices, type PublicService } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { PriceNotice } from "@/components/marketing/price-notice";
import { AddToOrder } from "@/components/orders/add-to-order";
import { QuoteButton } from "@/components/shop/quote-button";
import { SaveButton } from "@/components/shop/save-button";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return ((await getServices()) ?? []).map((service) => ({ slug: service.slug }));
}

const findService = async (slug: string) =>
  (await getServices())?.find((service) => service.slug === slug);

const describe = (service: PublicService) =>
  service.seoDescription ||
  service.summary ||
  `${service.title} by ${company.name} across Pakistan.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await findService((await params).slug);
  if (!service) return { title: "Service not found | AI Power Enterprises" };
  return pageMetadata({
    path: `/services/${service.slug}`,
    title: service.seoTitle || `${service.title} | AI Power Enterprises`,
    description: describe(service).slice(0, 170),
    ...(service.seoKeywords.length && { keywords: service.seoKeywords }),
    imageAlt: `${service.title} — AI Power Enterprises`,
  });
}

export default async function Page({ params }: Props) {
  const service = await findService((await params).slug);
  if (!service) notFound();

  const contact = await getContact();
  const path = `/services/${service.slug}`;
  const trail = [
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: service.shortTitle, url: path },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(trail),
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: service.title,
            description: describe(service),
            url: `${siteConfig.url}${path}`,
            provider: { "@id": `${siteConfig.url}/#organization` },
            areaServed: "PK",
            ...(service.category && { serviceType: service.category.name }),
            ...(service.image && { image: service.image.src }),
          },
        ]}
      />
      <PageHero trail={trail} title={service.title} text={service.summary}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <AddToOrder kind="service" id={service.id} path={path} className="rounded-xl px-6" />
          <QuoteButton
            name={service.title}
            path={path}
            variant="outline"
            className="h-12 rounded-xl border-hero-border bg-transparent px-5 text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"
          />
          <span className="text-sm font-semibold text-hero-accent">Price on request</span>
          {service.duration && (
            <span className="inline-flex items-center gap-1.5 text-sm text-hero-muted">
              <Clock className="size-4" aria-hidden="true" /> {service.duration}
            </span>
          )}
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-8 lg:py-14">
        <div className="space-y-6">
          <PriceNotice contact={contact} about={service.title} />
          {service.image && (
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-border/70">
              <Image
                src={service.image.src}
                alt={service.image.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 760px"
                className="object-cover"
                preload
              />
            </div>
          )}
          {service.description && (
            <div className="max-w-prose text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {service.description}
            </div>
          )}
          {service.href && (
            <Link
              href={service.href}
              className="inline-block text-sm font-semibold text-primary underline"
            >
              Read more about this area
            </Link>
          )}
        </div>
        <aside className="h-fit space-y-4 rounded-2xl border border-border/70 bg-card p-6 shadow-sm lg:sticky lg:top-32">
          {service.items.length > 0 && (
            <>
              <h2 className="font-display text-lg font-bold">What is included</h2>
              <ul className="space-y-2">
                {service.items.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </>
          )}
          <AddToOrder
            kind="service"
            id={service.id}
            path={path}
            className="h-11 w-full rounded-xl"
          />
          <QuoteButton
            name={service.title}
            path={path}
            variant="outline"
            className="h-11 w-full rounded-xl"
          />
          <SaveButton
            kind="service"
            id={service.id}
            path={path}
            className="h-11 w-full rounded-xl"
          />
          <Button asChild variant="outline" className="h-11 w-full rounded-xl">
            <a href={contact.telHref}>Call {contact.phone}</a>
          </Button>
        </aside>
      </div>
    </>
  );
}
