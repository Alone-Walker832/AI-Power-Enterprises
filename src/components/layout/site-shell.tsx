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
import { BUILT_IN_CONTACT } from "@/lib/built-in-contact";
import { getContact, getPosts, getProducts } from "@/lib/public-data";
import type { Contact } from "@/lib/public-map";

// One site-wide graph: Organization, WebSite and LocalBusiness, each declared once. Phone, email,
// address and hours are the ones saved in Settings, where the owner has saved any.
function siteGraph(contact: Contact) {
  const moved = contact.address !== BUILT_IN_CONTACT.address;
  // The map point and postal code belong to the built-in address only.
  const address = moved
    ? { "@type": "PostalAddress", streetAddress: contact.address, addressCountry: "PK" }
    : organizationSchema.address;
  const geo = moved ? undefined : organizationSchema.geo;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...stripContext(organizationSchema),
        "@id": `${siteConfig.url}/#organization`,
        knowsAbout: organizationKnowsAbout,
        hasOfferCatalog: organizationOfferCatalog,
        address,
        geo,
        contactPoint: organizationSchema.contactPoint.map((point) => ({
          ...point,
          telephone: point.contactType === "technical support" ? contact.whatsapp : contact.phone,
          ...(point.email && {
            email: point.contactType === "sales" ? contact.emailSales : contact.emailInfo,
          }),
        })),
      },
      { ...stripContext(websiteSchema), "@id": `${siteConfig.url}/#website` },
      {
        ...stripContext(localBusinessSchema),
        "@id": `${siteConfig.url}/#localbusiness`,
        parentOrganization: { "@id": `${siteConfig.url}/#organization` },
        telephone: contact.phone,
        email: contact.emailInfo,
        address,
        geo,
        // Free-text hours cannot be turned into opening times, so they are left out then.
        openingHoursSpecification:
          contact.hours === BUILT_IN_CONTACT.hours
            ? localBusinessSchema.openingHoursSpecification
            : undefined,
      },
    ],
  };
}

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
      <JsonLd data={[siteGraph(contact)]} />
      <div className="scroll-progress" aria-hidden="true" />
      <div className="relative flex min-h-screen flex-col">
        <TopHeader contact={contact} />
        <Navbar showAccount={isAuthConfigured()} contact={contact} />
        <main id="main-content" className="relative flex-1">
          {children}
        </main>
        <Footer contact={contact} extraLinks={extraLinks} />
        <ClientShell contact={contact} />
      </div>
    </>
  );
}
