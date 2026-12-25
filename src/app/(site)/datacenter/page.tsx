import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, serviceSchema, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  datacenterFaqs,
} from "@/content/datacenter";
import { DataCentreView } from "@/views/datacenter";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Data Centre Solutions — AI Power Enterprises",
});

export default async function Page() {
  const faqs = await getFaqs(PAGE_PATH, datacenterFaqs);
  const dcService = services.find((s) => s.slug === "datacenter");
  const serviceLd = dcService ? serviceSchema(dcService) : null;
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: "Data Centre", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(faqs);

  return (
    <>
      <JsonLd data={[serviceLd, breadcrumbLd, faqLd]} />
      <DataCentreView faqs={faqs} />
    </>
  );
}
