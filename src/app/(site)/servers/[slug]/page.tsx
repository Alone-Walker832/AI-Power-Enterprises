import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServerDetail } from "@/components/servers/server-detail";
import { JsonLd } from "@/components/shared/json-ld";
import { breadcrumbSchema } from "@/data/companyData";
import { getRelatedServers, getServer, getServers } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { getContact } from "@/lib/public-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getServers()).map((server) => ({ slug: server.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const server = await getServer((await params).slug);
  if (!server) return { title: "Server Not Found | AI Power Enterprises" };

  return pageMetadata({
    path: `/servers/${server.slug}`,
    title: server.seoTitle ?? `${server.model} in Pakistan | AI Power Enterprises`,
    description:
      server.seoDescription ??
      `${server.model}${server.description ? ` — ${server.description}` : "."} Available in Pakistan with deployment, firmware management and 24/7 SLA support.`,
    imageAlt: `${server.model} — AI Power Enterprises`,
  });
}

export default async function Page({ params }: Props) {
  const server = await getServer((await params).slug);
  if (!server) notFound();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", url: "/" },
            { name: "Servers", url: "/servers" },
            { name: server.shortModel, url: `/servers/${server.slug}` },
          ]),
        ]}
      />
      <ServerDetail
        server={server}
        related={await getRelatedServers(server, 6)}
        contact={await getContact()}
      />
    </>
  );
}
