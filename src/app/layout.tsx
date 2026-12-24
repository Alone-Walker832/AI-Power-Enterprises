import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "@/styles.css";
import { TopHeader } from "@/components/TopHeader";
import { ClientShell } from "@/components/layout/client-shell";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { JsonLd } from "@/components/shared/json-ld";
import { Toaster } from "@/components/ui/sonner";
import {
  company,
  localBusinessSchema,
  organizationKnowsAbout,
  organizationOfferCatalog,
  organizationSchema,
  siteConfig,
  stripContext,
  websiteSchema,
} from "@/data/companyData";
import { INDEX_ROBOTS, OG_IMAGE_URL } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-inter",
});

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

// Runs before first paint so the chosen theme never flashes.
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('ape-theme');var d=(s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark';var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: siteConfig.themeColor,
  colorScheme: "light dark",
};

// Defaults for every page. There is deliberately no canonical here: each page sets its own.
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.defaultTitle,
  description: siteConfig.defaultDescription,
  keywords: siteConfig.defaultKeywords.join(", "),
  authors: [{ name: company.name }],
  publisher: company.name,
  applicationName: company.name,
  robots: INDEX_ROBOTS,
  referrer: "strict-origin-when-cross-origin",
  formatDetection: { telephone: false },
  manifest: "/site.webmanifest",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: company.name },
  openGraph: {
    type: "website",
    siteName: company.name,
    title: siteConfig.defaultTitle,
    description: siteConfig.defaultDescription,
    url: siteConfig.url,
    locale: siteConfig.locale,
    images: [
      {
        url: OG_IMAGE_URL,
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: `${company.name} — ${company.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.defaultTitle,
    description: siteConfig.defaultDescription,
    images: [{ url: OG_IMAGE_URL, alt: company.name }],
  },
  other: {
    googlebot: "index, follow",
    "geo.region": "PK-SD",
    "geo.placename": "Karachi",
    "geo.position": `${company.geo.latitude};${company.geo.longitude}`,
    ICBM: `${company.geo.latitude}, ${company.geo.longitude}`,
    "apple-mobile-web-app-capable": "yes",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en-PK"
      dir="ltr"
      className={`${inter.variable} scroll-smooth antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-background font-sans text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-6 focus:py-3 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-xl focus:ring-2 focus:ring-white/50"
        >
          Skip to main content
        </a>
        <JsonLd data={[SITE_GRAPH]} />
        <div className="relative flex min-h-screen flex-col">
          <TopHeader />
          <Navbar />
          <main id="main-content" className="relative flex-1">
            {children}
          </main>
          <Footer />
          <Toaster richColors closeButton position="top-center" />
          <ClientShell />
        </div>
      </body>
    </html>
  );
}
