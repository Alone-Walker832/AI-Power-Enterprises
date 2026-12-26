/** "Request a quote" links of the service pages written into the website. */
import { services, type ServiceSlug } from "@/data/companyData";
import { quoteHref } from "./public-map";

export function serviceQuoteHref(slug: ServiceSlug) {
  const service = services.find((entry) => entry.slug === slug);
  return service ? quoteHref(service.title, service.path) : "/contact#request";
}
