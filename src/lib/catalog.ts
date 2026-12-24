/**
 * Server catalog data access. Components only ever see `CatalogServer`, so Phase 4 can
 * replace the file-based source with database queries without touching the UI.
 */
import { allServers, type ServerModel } from "@/data/servers/source";

export type ServerImage = { src: string; alt: string };

export type ServerSpec = { label: string; value: string };

export type CatalogServer = {
  brand: "hpe" | "dell";
  slug: string;
  model: string;
  shortModel: string;
  generation: string;
  generationYear: string;
  formFactor: "1U" | "2U" | "4U";
  category: ServerModel["category"];
  tagline: string;
  description: string;
  cpu: string;
  sockets: number;
  ram: string;
  dimmSlots: number;
  storage: string;
  raid: string | null;
  /** iDRAC on Dell, iLO on HPE. */
  idrac: string;
  condition: string | null;
  stock: number | null;
  /** Further specification rows, in display order. */
  specs: ServerSpec[];
  highlights: string[];
  useCases: string[];
  featured: boolean;
  status: "published" | "draft";
  gallery: ServerImage[];
};

function toCatalogServer(source: ServerModel): CatalogServer {
  return {
    brand: source.brand,
    slug: source.id,
    model: source.model,
    shortModel: source.shortModel,
    generation: source.generation,
    generationYear: source.generationYear,
    formFactor: source.formFactor,
    category: source.category,
    tagline: source.tagline,
    description: source.description,
    cpu: source.specs.processors,
    sockets: source.specs.sockets,
    ram: source.specs.maxMemory,
    dimmSlots: source.specs.memorySlots,
    storage: source.specs.driveSlots,
    // Not part of the recovered data. Left empty until confirmed, never guessed.
    raid: null,
    idrac: source.specs.management,
    condition: null,
    stock: null,
    specs: [
      { label: "Networking", value: source.specs.networking },
      { label: "Power Supply", value: source.specs.psu },
    ],
    highlights: source.highlights,
    useCases: source.useCases,
    featured: source.isFeatured ?? false,
    status: "published",
    gallery: [],
  };
}

const catalog = allServers.map(toCatalogServer);

export async function getServers(): Promise<CatalogServer[]> {
  return catalog.filter((server) => server.status === "published");
}

export async function getServer(slug: string): Promise<CatalogServer | undefined> {
  return (await getServers()).find((server) => server.slug === slug);
}

export async function getRelatedServers(
  server: CatalogServer,
  limit = 4,
): Promise<CatalogServer[]> {
  return (await getServers())
    .filter(
      (other) =>
        other.slug !== server.slug &&
        other.brand === server.brand &&
        other.formFactor === server.formFactor,
    )
    .slice(0, limit);
}
