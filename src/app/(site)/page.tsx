import type { Metadata } from "next";
import Script from "next/script";
import { JsonLd } from "@/components/shared/json-ld";
import {
  HOME_PAGE_SCHEMA,
  PAGE_DESCRIPTION,
  PAGE_KEYWORDS,
  PAGE_PATH,
  PAGE_TITLE,
} from "@/content/home";
import { company } from "@/data/companyData";
import {
  getContact,
  getPosts,
  getProducts,
  getPublishedServices,
  getServices,
  homeFromDatabase,
} from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import HomeView from "@/views/home";
import { faqPageSchema } from "@/data/companyData";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: `${company.name} — Enterprise IT Infrastructure & Managed Services`,
});

// Google Analytics renders only when an ID is configured. VITE_GA_ID is the earlier name.
const gaId = process.env["NEXT_PUBLIC_GA_ID"] ?? process.env["VITE_GA_ID"];

/** The sections read from the dashboard, or null while the owner keeps the built-in home page. */
async function databaseSections() {
  if (!(await homeFromDatabase())) return null;
  const [products, services, serviceList, posts, contact] = await Promise.all([
    getProducts(),
    getPublishedServices(),
    getServices(),
    getPosts(),
    getContact(),
  ]);
  return {
    products: products.filter((product) => product.featured).slice(0, 4),
    services: services
      .filter((service) => service.featured)
      .slice(0, 8)
      .map((service) => ({
        title: service.title,
        summary: service.summary,
        // A service has its own page only while the services page reads the dashboard.
        link: serviceList ? `/services/${service.slug}` : service.href || "/services",
      })),
    posts: posts.slice(0, 3),
    contact,
  };
}

export default async function Page() {
  // The home page has questions only when the owner has written some for it.
  const faqs = await getFaqs("/", []);
  return (
    <>
      <JsonLd data={[HOME_PAGE_SCHEMA, faqs.length ? faqPageSchema(faqs) : null]} />
      <HomeView database={await databaseSections()} faqs={faqs} />
      {gaId && /^G-[A-Z0-9]+$/.test(gaId) && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
          <Script id="ga-init">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      )}
    </>
  );
}
