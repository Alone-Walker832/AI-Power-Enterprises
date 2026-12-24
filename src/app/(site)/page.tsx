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
import { pageMetadata } from "@/lib/seo";
import HomeView from "@/views/home";

export const metadata: Metadata = pageMetadata({
  path: PAGE_PATH,
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: PAGE_KEYWORDS,
  imageAlt: `${company.name} — Enterprise IT Infrastructure & Managed Services`,
});

// Google Analytics renders only when an ID is configured. VITE_GA_ID is the earlier name.
const gaId = process.env["NEXT_PUBLIC_GA_ID"] ?? process.env["VITE_GA_ID"];

export default function Page() {
  return (
    <>
      <JsonLd data={[HOME_PAGE_SCHEMA]} />
      <HomeView />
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
