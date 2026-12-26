import type { Metadata } from "next";
import { company, siteConfig } from "@/data/companyData";

export const INDEX_ROBOTS =
  "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

export const OG_IMAGE_URL = `${siteConfig.url}${siteConfig.ogImage}`;

type PageSeo = {
  /** Path starting with "/". */
  path: string;
  title: string;
  description: string;
  keywords?: readonly string[];
  imageAlt: string;
};

/** Search engines cut a long description off, so it is cut at a word here instead. */
export function clip(text: string, max = 170) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1).replace(/\s+\S*$/, "");
  return `${cut.replace(/[\s,;:.–—-]+$/, "")}…`;
}

/**
 * Complete head metadata for an indexable page. Next.js replaces nested objects
 * (openGraph, twitter) instead of merging them, so every field is set here.
 */
export function pageMetadata({ path, title, keywords, imageAlt, ...page }: PageSeo): Metadata {
  const description = clip(page.description);
  const url = `${siteConfig.url}${path}`;

  return {
    title,
    description,
    keywords: (keywords ?? siteConfig.defaultKeywords).join(", "),
    robots: INDEX_ROBOTS,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: company.name,
      title,
      description,
      url,
      locale: siteConfig.locale,
      images: [{ url: OG_IMAGE_URL, type: "image/jpeg", width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: OG_IMAGE_URL, alt: company.name }],
    },
  };
}
