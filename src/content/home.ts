import { company, services, siteConfig } from "@/data/companyData";

export const PAGE_PATH = "/";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Enterprise IT Services in Pakistan | AI Power Enterprises";
export const PAGE_DESCRIPTION =
  "Enterprise IT infrastructure, servers, storage, networking, IP CCTV and 24/7 SLA support across Pakistan. 3 offices, 30-minute response.";
export const PAGE_KEYWORDS = [
  "IT services Pakistan",
  "enterprise IT Karachi",
  "IT infrastructure Pakistan",
  "data centre solutions Pakistan",
  "server support Karachi",
  "storage solutions Pakistan",
  "networking solutions Pakistan",
  "CCTV solutions Pakistan",
  "managed IT services Pakistan",
  "24/7 IT support Karachi",
  "SLA support Pakistan",
  "systems integration Pakistan",
];

// The WebSite node lives once, in the root layout graph. This page adds only its own nodes.
const homeWebPageNode = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${PAGE_URL}#webpage`,
  url: PAGE_URL,
  name: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  inLanguage: "en-PK",
  isPartOf: { "@id": `${siteConfig.url}/#website` },
  about: { "@id": `${siteConfig.url}/#organization` },
  primaryImageOfPage: {
    "@type": "ImageObject",
    url: `${siteConfig.url}${siteConfig.ogImage}`,
    width: 1200,
    height: 630,
  },
  breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
};

// ─── Service catalogue as a ranked ItemList ──────────────────────
const serviceItemListNode = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "@id": `${PAGE_URL}#services`,
  name: "Enterprise IT Services — AI Power Enterprises",
  description: PAGE_DESCRIPTION,
  numberOfItems: services.length,
  itemListOrderType: "https://schema.org/ItemListUnordered" as const,
  itemListElement: services.map((service, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: service.title,
    description: service.summary,
    url: `${siteConfig.url}${service.path}`,
  })),
};

// ─── Homepage breadcrumb is just "Home" (single level) ───────────
// A breadcrumb on the homepage that lists child pages misrepresents
// the hierarchy, so only the self entry is emitted.
const homeBreadcrumbNode = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "@id": `${PAGE_URL}#breadcrumb`,
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: PAGE_URL,
    },
  ],
};

export const HOME_PAGE_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [homeWebPageNode, serviceItemListNode, homeBreadcrumbNode],
};
