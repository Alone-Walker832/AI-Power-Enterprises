import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, serviceSchema, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  managedFaqs,
} from "@/content/managed-services";
import { ManagedServicesView } from "@/views/managed-services";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Managed IT Services — AI Power Enterprises",
});

export default async function Page() {
  const faqs = await getFaqs(PAGE_PATH, managedFaqs);
  const managedService = services.find((s) => s.slug === "managed-services");
  const serviceLd = managedService ? serviceSchema(managedService) : null;
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: "Managed Services", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(faqs);

  return (
    <>
      <JsonLd data={[serviceLd, breadcrumbLd, faqLd]} />
      <ManagedServicesView faqs={faqs} />
    </>
  );
}
