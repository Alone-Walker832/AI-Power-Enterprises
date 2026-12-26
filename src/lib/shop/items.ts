import "server-only";

/** Names and addresses of cart and wishlist lines. A hidden item comes back without them. */
export const LINE_ITEMS =
  "products(name, slug), servers(model, slug), services(title, slug)" as const;

type Named = {
  products?: { name: string; slug: string } | null;
  servers?: { model: string; slug: string } | null;
  services?: { title: string; slug: string } | null;
};

export function lineItem(line: unknown) {
  const { products, servers, services } = line as Named;
  if (products) return { name: products.name, href: `/products/${products.slug}` };
  if (servers) return { name: servers.model, href: `/servers/${servers.slug}` };
  if (services) return { name: services.title, href: `/services/${services.slug}` };
  return { name: "No longer available", href: null };
}
