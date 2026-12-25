/**
 * Turns built-in models and database rows into the one shape the public pages render. No
 * framework imports: unit tests load this file directly.
 */
import type { ServerModel } from "../data/servers/source";

export type ServerImage = { src: string; alt: string };

export type ServerSpec = { label: string; value: string };

export type CatalogServer = {
  /** Present only for a model saved in the dashboard: only those can be ordered. */
  id?: string;
  brand: "hpe" | "dell";
  slug: string;
  model: string;
  shortModel: string;
  /** Text fields may be empty; the pages hide what is empty. */
  generation: string;
  generationYear: string;
  formFactor: string;
  category: string;
  tagline: string;
  description: string;
  cpu: string;
  sockets: number | null;
  ram: string;
  dimmSlots: number | null;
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
  seoTitle?: string;
  seoDescription?: string;
};

export function fromBuiltIn(source: ServerModel): CatalogServer {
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

/** A row of public.servers with its images. */
export interface ServerRow {
  id?: string;
  slug: string;
  brand: string;
  model: string;
  short_model: string | null;
  generation: string | null;
  generation_year: string | null;
  form_factor: string | null;
  category: string | null;
  tagline: string | null;
  description: string | null;
  cpu: string | null;
  sockets: number | null;
  ram: string | null;
  dimm_slots: number | null;
  storage: string | null;
  raid: string | null;
  idrac: string | null;
  condition: string | null;
  stock: number | null;
  specs: unknown;
  highlights: string[] | null;
  use_cases: string[] | null;
  featured: boolean;
  seo_title: string | null;
  seo_description: string | null;
  server_images?: { path: string; alt: string; sort_order: number }[] | null;
}

/** Which section of the catalog page a model belongs to, when none was chosen. */
export function catalogGroup(brand: string, category: string | null, formFactor: string | null) {
  if (brand === "hpe") return "dl380";
  if (category && ["featured-2u", "1u", "2u", "4u"].includes(category)) return category;
  const form = (formFactor ?? "").toLowerCase();
  return ["1u", "4u"].includes(form) ? form : "2u";
}

const specRows = (specs: unknown): ServerSpec[] =>
  Array.isArray(specs)
    ? specs.filter((s): s is ServerSpec =>
        Boolean(s && typeof s === "object" && s.label && s.value),
      )
    : [];

/** Null for a brand the public pages cannot show. */
export function fromRow(row: ServerRow, imageUrl: (path: string) => string): CatalogServer | null {
  const brand = row.brand;
  if (brand !== "dell" && brand !== "hpe") return null;
  return {
    ...(row.id && { id: row.id }),
    brand,
    slug: row.slug,
    model: row.model,
    shortModel: row.short_model || row.model,
    generation: row.generation ?? "",
    generationYear: row.generation_year ?? "",
    formFactor: row.form_factor ?? "",
    category: catalogGroup(brand, row.category, row.form_factor),
    tagline: row.tagline ?? "",
    description: row.description ?? "",
    cpu: row.cpu ?? "",
    sockets: row.sockets,
    ram: row.ram ?? "",
    dimmSlots: row.dimm_slots,
    storage: row.storage ?? "",
    raid: row.raid || null,
    idrac: row.idrac ?? "",
    condition: row.condition || null,
    stock: row.stock,
    specs: specRows(row.specs),
    highlights: row.highlights ?? [],
    useCases: row.use_cases ?? [],
    featured: row.featured,
    status: "published",
    gallery: [...(row.server_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((image, index) => ({
        src: imageUrl(image.path),
        alt: image.alt || `${row.model} photo ${index + 1}`,
      })),
    ...(row.seo_title && { seoTitle: row.seo_title }),
    ...(row.seo_description && { seoDescription: row.seo_description }),
  };
}

/**
 * A built-in model as a new row of public.servers. No images: the built-in models have none, and
 * photos are added from the dashboard.
 */
export function toRow(server: CatalogServer, sortOrder: number) {
  return {
    slug: server.slug,
    brand: server.brand,
    model: server.model,
    short_model: server.shortModel,
    generation: server.generation,
    generation_year: server.generationYear,
    form_factor: server.formFactor,
    category: server.category,
    tagline: server.tagline,
    description: server.description,
    cpu: server.cpu,
    sockets: server.sockets,
    ram: server.ram,
    dimm_slots: server.dimmSlots,
    storage: server.storage,
    raid: server.raid,
    idrac: server.idrac,
    condition: server.condition,
    specs: server.specs,
    highlights: server.highlights,
    use_cases: server.useCases,
    featured: server.featured,
    status: "published" as const,
    sort_order: sortOrder,
  };
}

/**
 * The built-in models, each replaced by the database entry with the same address, followed by the
 * entries that are only in the database.
 */
export function mergeCatalog(builtIn: CatalogServer[], stored: CatalogServer[]): CatalogServer[] {
  const bySlug = new Map(stored.map((server) => [server.slug, server]));
  const merged = builtIn.map((server) => {
    const replacement = bySlug.get(server.slug);
    bySlug.delete(server.slug);
    return replacement ?? server;
  });
  return [...merged, ...bySlug.values()];
}
