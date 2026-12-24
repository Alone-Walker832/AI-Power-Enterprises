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
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd data={[SITE_GRAPH]} />
      <div className="relative flex min-h-screen flex-col">
        <TopHeader />
        <Navbar showAccount={isAuthConfigured()} />
        <main id="main-content" className="relative flex-1">
          {children}
        </main>
        <Footer />
        <ClientShell />
      </div>
    </>
  );
}
