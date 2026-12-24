import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, serviceSchema, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  networkingFaqs,
} from "@/content/networking";
import { NetworkingView } from "@/views/networking";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Enterprise Networking Solutions — AI Power Enterprises",
});

export default function Page() {
  const networkService = services.find((s) => s.slug === "networking");
  const serviceLd = networkService ? serviceSchema(networkService) : null;
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: "Networking", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(networkingFaqs);

  return (
    <>
      <JsonLd data={[serviceLd, breadcrumbLd, faqLd]} />
      <NetworkingView />
    </>
  );
}
