import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, serviceSchema, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import { PAGE_PATH, PAGE_TITLE, PAGE_DESCRIPTION, PAGE_KEYWORDS, cctvFaqs } from "@/content/cctv";
import { CctvView } from "@/views/cctv";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "IP CCTV & Surveillance — AI Power Enterprises",
});

export default async function Page() {
  const faqs = await getFaqs(PAGE_PATH, cctvFaqs);
  const cctvService = services.find((s) => s.slug === "cctv");
  const serviceLd = cctvService ? serviceSchema(cctvService) : null;
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: "CCTV & Surveillance", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(faqs);

  return (
    <>
      <JsonLd data={[serviceLd, breadcrumbLd, faqLd]} />
      <CctvView faqs={faqs} />
    </>
  );
}
