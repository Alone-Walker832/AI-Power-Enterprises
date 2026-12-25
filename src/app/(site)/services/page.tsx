import type { Metadata } from "next";
import { PageHero } from "@/components/content/page-hero";
import { ServiceListing } from "@/components/services/service-listing";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, siteConfig, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_URL,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  servicesFaqs,
} from "@/content/services";
import { getContact, getFaqs, getPartners, getServices } from "@/lib/public-data";
import { ServicesView } from "@/views/services";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Enterprise IT Services — AI Power Enterprises",
});

export default async function Page() {
  // Null until the owner switches this page to the dashboard in Settings.
  const stored = await getServices();
  const [contact, faqs, partners] = await Promise.all([
    getContact(),
    getFaqs(PAGE_PATH, servicesFaqs),
    getPartners(),
  ]);
  const listed = stored
    ? stored.map((s) => ({ title: s.title, summary: s.summary, path: `/services/${s.slug}` }))
    : services;

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    inLanguage: "en-PK",
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    mainEntity: {
      "@type": "ItemList",
      name: "Enterprise IT Services",
      numberOfItems: listed.length,
      itemListElement: listed.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: s.title,
        description: s.summary,
        url: `${siteConfig.url}${s.path}`,
      })),
    },
  };
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: PAGE_PATH },
  ]);
  // The questions are printed by the built-in page only, so only then are they declared.
  const faqLd = stored ? null : faqPageSchema(faqs);

  return (
    <>
      <JsonLd data={[collectionLd, breadcrumbLd, faqLd]} />
      {stored ? (
        <>
          <PageHero
            trail={[
              { name: "Home", url: "/" },
              { name: "Services", url: PAGE_PATH },
            ]}
            title="Enterprise IT Services"
            text="Choose a service and book it. Our team confirms the scope and price with you."
          />
          <ServiceListing services={stored} />
        </>
      ) : (
        <ServicesView contact={contact} faqs={faqs} partners={partners} />
      )}
    </>
  );
}
