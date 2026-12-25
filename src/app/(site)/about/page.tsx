import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { siteConfig, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_URL,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  aboutFaqs,
} from "@/content/about";
import { AboutView } from "@/views/about";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "About AI Power Enterprises — Enterprise IT Partner",
});

export default async function Page() {
  const faqs = await getFaqs(PAGE_PATH, aboutFaqs);
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "About", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(faqs);
  const aboutLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    inLanguage: "en-PK",
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    about: { "@id": `${siteConfig.url}/#organization` },
    mainEntity: { "@id": `${siteConfig.url}/#organization` },
  };

  return (
    <>
      <JsonLd data={[aboutLd, breadcrumbLd, faqLd]} />
      <AboutView faqs={faqs} />
    </>
  );
}
