import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, serviceSchema, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  storageFaqs,
} from "@/content/storage";
import { StorageView } from "@/views/storage";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Enterprise Storage & Backup Solutions — AI Power Enterprises",
});

export default async function Page() {
  const faqs = await getFaqs(PAGE_PATH, storageFaqs);
  const storageService = services.find((s) => s.slug === "storage");
  const serviceLd = storageService ? serviceSchema(storageService) : null;
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: "Storage & Backup", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(faqs);

  return (
    <>
      <JsonLd data={[serviceLd, breadcrumbLd, faqLd]} />
      <StorageView faqs={faqs} />
    </>
  );
}
