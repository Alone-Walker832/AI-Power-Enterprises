import type { Metadata } from "next";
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
import { ServicesView } from "@/views/services";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Enterprise IT Services — AI Power Enterprises",
});

export default function Page() {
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
      numberOfItems: services.length,
      itemListElement: services.map((s, i) => ({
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
  const faqLd = faqPageSchema(servicesFaqs);

  return (
    <>
      <JsonLd data={[collectionLd, breadcrumbLd, faqLd]} />
      <ServicesView />
    </>
  );
}
