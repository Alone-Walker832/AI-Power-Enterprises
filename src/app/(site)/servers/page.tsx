import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { services, serviceSchema, breadcrumbSchema, faqPageSchema } from "@/data/companyData";
import {
  PAGE_PATH,
  PAGE_TITLE,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  serversFaqs,
} from "@/content/servers";
import { ServerCatalog } from "@/components/servers/server-catalog";
import { getServers } from "@/lib/catalog";
import { ServersView } from "@/views/servers";
import { getFaqs } from "@/lib/public-data";
import { getContact } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: "Enterprise Servers & Storage — AI Power Enterprises",
});

export default async function Page() {
  const faqs = await getFaqs(PAGE_PATH, serversFaqs);
  const serverService = services.find((s) => s.slug === "servers");
  const serviceLd = serverService ? serviceSchema(serverService) : null;
  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: "Servers & Compute", url: PAGE_PATH },
  ]);
  const faqLd = faqPageSchema(faqs);

  return (
    <>
      <JsonLd data={[serviceLd, breadcrumbLd, faqLd]} />
      {/* Catalog first; it carries the only H1. The service content follows. */}
      <div>
        <ServerCatalog servers={await getServers()} contact={await getContact()} />
      </div>
      <ServersView faqs={faqs} />
    </>
  );
}
