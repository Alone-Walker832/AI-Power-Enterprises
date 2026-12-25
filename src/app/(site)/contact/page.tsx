import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { getContact } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { company, siteConfig, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_URL,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  contactFaqs,
} from "@/content/contact";
import { ContactView } from "@/views/contact";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Contact AI Power Enterprises — Karachi, Pakistan",
});

export default async function Page() {
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Contact", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(contactFaqs);
  const contactLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    inLanguage: "en-PK",
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    about: { "@id": `${siteConfig.url}/#organization` },
    mainEntity: {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      contactPoint: [
        {
          "@type": "ContactPoint",
          telephone: company.phone,
          contactType: "customer service",
          areaServed: "PK",
          availableLanguage: ["en", "ur"],
        },
        {
          "@type": "ContactPoint",
          telephone: company.whatsapp,
          contactType: "technical support",
          areaServed: "PK",
          availableLanguage: ["en", "ur"],
        },
      ],
    },
  };

  return (
    <>
      <JsonLd data={[contactLd, breadcrumbLd, faqLd]} />
      <ContactView contact={await getContact()} />
    </>
  );
}
