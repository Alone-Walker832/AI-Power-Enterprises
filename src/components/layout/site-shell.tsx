import type { ReactNode } from "react";
import { TopHeader } from "@/components/TopHeader";
import { ClientShell } from "@/components/layout/client-shell";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { JsonLd } from "@/components/shared/json-ld";
import {
  localBusinessSchema,
  organizationKnowsAbout,
  organizationOfferCatalog,
  organizationSchema,
  siteConfig,
  stripContext,
  websiteSchema,
} from "@/data/companyData";
import { isAuthConfigured } from "@/lib/auth/config";
import { getContact, getPosts, getProducts } from "@/lib/public-data";

// One site-wide graph: Organization, WebSite and LocalBusiness, each declared once.
const SITE_GRAPH = {
  "@context": "https://schema.org",
  "@graph": [
    {
      ...stripContext(organizationSchema),
      "@id": `${siteConfig.url}/#organization`,
      knowsAbout: organizationKnowsAbout,
      hasOfferCatalog: organizationOfferCatalog,
    },
    { ...stripContext(websiteSchema), "@id": `${siteConfig.url}/#website` },
    {
      ...stripContext(localBusinessSchema),
      "@id": `${siteConfig.url}/#localbusiness`,
      parentOrganization: { "@id": `${siteConfig.url}/#organization` },
    },
  ],
};

/** Header, footer and floating buttons of the public website. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const contact = await getContact();
  // The header order is fixed, so new pages are linked from the footer, once they have content.
  const [products, posts] = await Promise.all([
    getProducts().catch(() => []),
    getPosts().catch(() => []),
  ]);
  const extraLinks = [
    ...(products.length ? [{ label: "Products", to: "/products" }] : []),
    ...(posts.length ? [{ label: "Blog", to: "/blog" }] : []),
  ];

  return (
    <>
      <JsonLd data={[SITE_GRAPH]} />
      <div className="relative flex min-h-screen flex-col">
        <TopHeader contact={contact} />
        <Navbar showAccount={isAuthConfigured()} contact={contact} />
        <main id="main-content" className="relative flex-1">
          {children}
        </main>
        <Footer contact={contact} extraLinks={extraLinks} />
        <ClientShell whatsappHref={contact.whatsappHref} />
      </div>
    </>
  );
}
