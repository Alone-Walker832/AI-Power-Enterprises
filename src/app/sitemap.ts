import type { MetadataRoute } from "next";
import { siteConfig } from "@/data/companyData";
import staticPages from "@/data/sitemap-static.json";
import { getServers } from "@/lib/catalog";
import { getPosts, getProducts, getServices } from "@/lib/public-data";

export const revalidate = 300;

type Entry = MetadataRoute.Sitemap[number];

/**
 * The built-in pages (dated at build time) plus whatever the public pages currently show: server
 * models follow the catalog source chosen in Settings, and only published items are listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [servers, products, posts, services] = await Promise.all([
    getServers(),
    getProducts(),
    getPosts(),
    getServices(),
  ]);
  const page = (path: string, priority: number, lastModified?: string): Entry => ({
    url: `${siteConfig.url}${path}`,
    changeFrequency: "monthly",
    priority,
    ...(lastModified && { lastModified }),
  });

  return [
    ...(staticPages as { path: string; priority: number; lastModified: string }[]).map((entry) =>
      page(entry.path, entry.priority, entry.lastModified),
    ),
    ...servers.map((server) => page(`/servers/${server.slug}`, 0.6)),
    ...(products.length ? [page("/products", 0.8)] : []),
    ...products.map((product) => page(`/products/${product.slug}`, 0.6)),
    ...(services ?? []).map((service) => page(`/services/${service.slug}`, 0.7)),
    ...(posts.length ? [page("/blog", 0.7)] : []),
    ...posts.map((post) => page(`/blog/${post.slug}`, 0.6, post.updatedAt.slice(0, 10))),
  ];
}
