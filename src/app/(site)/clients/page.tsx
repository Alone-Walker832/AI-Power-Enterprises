import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { clients, partners, siteConfig, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_URL,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  clientsFaqs,
} from "@/content/clients";
import { ClientsView } from "@/views/clients";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Clients & Partners — AI Power Enterprises",
});

export default function Page() {
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Clients", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(clientsFaqs);
  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    inLanguage: "en-PK",
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    about: { "@id": `${siteConfig.url}/#organization` },
    mainEntity: {
      "@type": "ItemList",
      name: "Enterprise Clients",
      numberOfItems: clients.length,
      itemListElement: clients.map((client, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: client.name,
        description: `${client.tag} — AI Power Enterprises client`,
      })),
    },
    mentions: {
      "@type": "ItemList",
      name: "Technology Partners",
      numberOfItems: partners.length,
      itemListElement: partners.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.name,
        description: p.focus,
      })),
    },
  };

  return (
    <>
      <JsonLd data={[collectionLd, breadcrumbLd, faqLd]} />
      <ClientsView />
    </>
  );
}
