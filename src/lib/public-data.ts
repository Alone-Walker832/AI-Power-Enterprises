import "server-only";
/**
 * Everything the public pages read from the database, with the public (anon) key: row level
 * security returns published rows only, and the queries say so too. Results are cached and the
 * dashboard refreshes them after every change.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import {
  clients as builtInClients,
  company,
  metrics as builtInMetrics,
  partners as builtInPartners,
  type ClientCategory,
} from "@/data/companyData";
import { publicImageUrl } from "@/lib/admin/storage";
import { SLUG_PATTERN } from "@/lib/admin/text";
import { supabaseConfig } from "@/lib/auth/config";
import { BUILT_IN_CONTACT } from "./built-in-contact";
import { PUBLIC_TAG } from "./catalog-tag";
import {
  contactFrom,
  localise,
  type CategoryRef,
  type Contact,
  type ContactValues,
  type Image,
  type ProductSummary,
} from "./public-map";
import { HOME_SOURCE_KEY, SERVICES_SOURCE_KEY, type ListSourceKey } from "./settings";

// The database (or a newer column) has not been set up yet: nothing to read, not an outage.
const NOT_SET_UP = new Set(["42P01", "PGRST205"]);
let buildReadFailed = false;

type Answer = { data: unknown; error: { code?: string; message: string } | null };

async function ask<T>(query: PromiseLike<Answer>): Promise<T> {
  const { data, error } = await query;
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}

/**
 * A cached read. Without a database, or while building, the answer is `empty`. While running, a
 * failure is thrown: a static page then keeps serving its last good copy, and a dynamic page
 * shows the error screen with a retry button.
 */
function reader<A extends string[], T>(
  name: string,
  empty: T,
  work: (db: SupabaseClient, ...args: A) => Promise<T>,
) {
  const cached = unstable_cache(
    (...args: A) => {
      const config = supabaseConfig()!;
      const db = createClient(config.url, config.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8_000) }),
        },
      });
      return work(db, ...args);
    },
    [name],
    { tags: [PUBLIC_TAG], revalidate: 300 },
  );
  return cache(async (...args: A): Promise<T> => {
    if (!supabaseConfig()) return empty;
    const building = process.env["NEXT_PHASE"] === "phase-production-build";
    if (building && buildReadFailed) return empty;
    try {
      return await cached(...args);
    } catch (error) {
      const code = (error as { code?: string }).code;
      console.error(`[public] ${name} not read:`, code || (error as Error).message);
      if (building) {
        buildReadFailed = true;
        return empty;
      }
      if (code && NOT_SET_UP.has(code)) return empty;
      throw error;
    }
  });
}

// ── Settings ─────────────────────────────────────────────────────────

const readSettings = reader("settings", {} as Record<string, unknown>, async (db) => {
  const rows = await ask<{ key: string; value: unknown }[]>(
    db.from("site_settings").select("key, value").eq("is_public", true),
  );
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
});

/** Never fails: the header and footer of every page depend on it. */
async function settings(): Promise<Record<string, unknown>> {
  try {
    return await readSettings();
  } catch {
    return {};
  }
}

export async function getContact(): Promise<Contact> {
  return contactFrom(await settings(), BUILT_IN_CONTACT, company.whatsappMessage);
}

export const homeFromDatabase = async () => (await settings())[HOME_SOURCE_KEY] === "database";

// ── Products ─────────────────────────────────────────────────────────

type ImageRow = { path: string; alt: string; sort_order: number };

const gallery = (bucket: string, name: string, rows: ImageRow[] | null | undefined): Image[] =>
  [...(rows ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image, index) => ({
      src: publicImageUrl(bucket, image.path),
      alt: image.alt || `${name} photo ${index + 1}`,
    }));

const PRODUCT_LIST =
  "id, slug, name, brand, sku, summary, stock, featured, created_at, categories(slug, name), product_images(path, alt, sort_order)";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  sku: string | null;
  summary: string | null;
  stock: number | null;
  featured: boolean;
  created_at: string;
  categories: CategoryRef | null;
  product_images: ImageRow[] | null;
};

const toSummary = (row: ProductRow): ProductSummary => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  brand: row.brand ?? "",
  sku: row.sku ?? "",
  summary: row.summary ?? "",
  stock: row.stock,
  featured: row.featured,
  createdAt: row.created_at,
  category: row.categories,
  image: gallery("product-images", row.name, row.product_images)[0] ?? null,
});

export const getProducts = reader("products", [] as ProductSummary[], async (db) => {
  const rows = await ask<ProductRow[]>(
    db
      .from("products")
      .select(PRODUCT_LIST)
      .eq("status", "published")
      .order("sort_order")
      .order("name")
      .limit(1000),
  );
  return rows.map(toSummary);
});

export type Product = ProductSummary & {
  description: string;
  condition: string;
  specs: { label: string; value: string }[];
  gallery: Image[];
  seoTitle: string;
  seoDescription: string;
};

export const getProduct = reader(
  "product",
  null as Product | null,
  async (db, slug: string): Promise<Product | null> => {
    if (!SLUG_PATTERN.test(slug)) return null;
    const row = await ask<
      | (ProductRow & {
          description: string | null;
          condition: string | null;
          specs: unknown;
          seo_title: string | null;
          seo_description: string | null;
        })
      | null
    >(
      db
        .from("products")
        .select(`${PRODUCT_LIST}, description, condition, specs, seo_title, seo_description`)
        .eq("status", "published")
        .eq("slug", slug)
        .maybeSingle(),
    );
    if (!row) return null;
    return {
      ...toSummary(row),
      description: row.description ?? "",
      condition: row.condition ?? "",
      specs: Array.isArray(row.specs)
        ? row.specs.filter((spec): spec is Product["specs"][number] =>
            Boolean(spec?.label && spec?.value),
          )
        : [],
      gallery: gallery("product-images", row.name, row.product_images),
      seoTitle: row.seo_title ?? "",
      seoDescription: row.seo_description ?? "",
    };
  },
);

// ── Services ─────────────────────────────────────────────────────────

export type PublicService = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  description: string;
  duration: string;
  href: string;
  items: string[];
  featured: boolean;
  image: Image | null;
  category: CategoryRef | null;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
};

export const getPublishedServices = reader("services", [] as PublicService[], async (db) => {
  const rows = await ask<Record<string, never>[]>(
    db
      .from("services")
      // Every column, so the page also works before migration 0012 adds "duration".
      .select("*, categories(slug, name)")
      .eq("status", "published")
      .order("sort_order")
      .order("title")
      .limit(200),
  );
  return rows.map((raw): PublicService => {
    const row = raw as unknown as {
      id: string;
      slug: string;
      title: string;
      short_title: string | null;
      summary: string | null;
      description: string | null;
      duration?: string | null;
      href: string | null;
      items: string[] | null;
      featured: boolean;
      image_path: string | null;
      categories: CategoryRef | null;
      seo_title: string | null;
      seo_description: string | null;
      seo_keywords: string[] | null;
    };
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      shortTitle: row.short_title || row.title,
      summary: row.summary ?? "",
      description: row.description ?? "",
      duration: row.duration ?? "",
      href: row.href ?? "",
      items: row.items ?? [],
      featured: row.featured,
      image: row.image_path
        ? { src: publicImageUrl("service-images", row.image_path), alt: row.title }
        : null,
      category: row.categories,
      seoTitle: row.seo_title ?? "",
      seoDescription: row.seo_description ?? "",
      seoKeywords: row.seo_keywords ?? [],
    };
  });
});

/**
 * The services to show from the database, or null to keep the built-in services page: the owner
 * has not switched it on, or there is nothing published yet.
 */
export async function getServices(): Promise<PublicService[] | null> {
  if ((await settings())[SERVICES_SOURCE_KEY] !== "database") return null;
  const services = await getPublishedServices();
  return services.length ? services : null;
}

// ── Blog ─────────────────────────────────────────────────────────────

export type PostSummary = {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  cover: Image | null;
  category: CategoryRef | null;
};

export type Post = PostSummary & { body: string; seoTitle: string; seoDescription: string };

const POST_LIST =
  "slug, title, excerpt, author_name, published_at, updated_at, cover_path, cover_alt, categories(slug, name)";

type PostRow = {
  slug: string;
  title: string;
  excerpt: string | null;
  author_name: string | null;
  published_at: string;
  updated_at: string;
  cover_path: string | null;
  cover_alt: string | null;
  categories: CategoryRef | null;
};

const toPost = (row: PostRow): PostSummary => ({
  slug: row.slug,
  title: row.title,
  excerpt: row.excerpt ?? "",
  author: row.author_name ?? "",
  publishedAt: row.published_at,
  updatedAt: row.updated_at,
  cover: row.cover_path
    ? { src: publicImageUrl("blog-images", row.cover_path), alt: row.cover_alt || row.title }
    : null,
  category: row.categories,
});

export const getPosts = reader("posts", [] as PostSummary[], async (db) => {
  const rows = await ask<PostRow[]>(
    db
      .from("blog_posts")
      .select(POST_LIST)
      .eq("status", "published")
      // A post dated in the future stays hidden until then.
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(200),
  );
  return rows.map(toPost);
});

export const getPost = reader(
  "post",
  null as Post | null,
  async (db, slug: string): Promise<Post | null> => {
    if (!SLUG_PATTERN.test(slug)) return null;
    const row = await ask<
      | (PostRow & {
          body: string | null;
          seo_title: string | null;
          seo_description: string | null;
        })
      | null
    >(
      db
        .from("blog_posts")
        .select(`${POST_LIST}, body, seo_title, seo_description`)
        .eq("status", "published")
        .lte("published_at", new Date().toISOString())
        .eq("slug", slug)
        .maybeSingle(),
    );
    return row
      ? {
          ...toPost(row),
          body: row.body ?? "",
          seoTitle: row.seo_title ?? "",
          seoDescription: row.seo_description ?? "",
        }
      : null;
  },
);

// ── Partners, clients, FAQs and homepage numbers ─────────────────────
// Each switches to the dashboard under Settings. An empty or unreadable list keeps the built-in one.

async function fromDashboard<T>(key: ListSourceKey, read: () => Promise<T[]>): Promise<T[] | null> {
  if ((await settings())[key] !== "database") return null;
  try {
    const rows = await read();
    return rows.length ? rows : null;
  } catch {
    return null;
  }
}

export type Partner = {
  name: string;
  focus: string;
  badge: string;
  website: string | null;
  logo: (typeof builtInPartners)[number]["logo"] | string | null;
};

const readPartners = reader("partners", [] as Partner[], async (db) => {
  const rows = await ask<
    {
      name: string;
      focus: string | null;
      badge: string | null;
      website: string | null;
      logo_path: string | null;
    }[]
  >(
    db
      .from("partners")
      .select("name, focus, badge, website, logo_path")
      .eq("status", "published")
      .order("sort_order")
      .order("name"),
  );
  return rows.map((row) => ({
    name: row.name,
    focus: row.focus ?? "",
    badge: row.badge ?? "",
    website: row.website,
    logo: row.logo_path ? publicImageUrl("site-images", row.logo_path) : null,
  }));
});

const builtInLogo = (name: string) =>
  builtInPartners.find(
    (partner) => partner.name.split(" ")[0]!.toLowerCase() === name.split(" ")[0]!.toLowerCase(),
  )?.logo ?? null;

export const getPartners = cache(async (): Promise<Partner[]> => {
  const rows = await fromDashboard("content.partners_source", readPartners);
  // A partner saved without a logo keeps the one the website already has for it.
  return rows
    ? rows.map((row) => ({ ...row, logo: row.logo ?? builtInLogo(row.name) }))
    : builtInPartners.map((partner) => ({ ...partner, website: null }));
});

/** The partners relevant to one topic, matched by the first word of their name. */
export async function partnersNamed(...names: string[]): Promise<Partner[]> {
  const first = (name: string) => name.split(" ")[0]!.toLowerCase();
  const wanted = names.map(first);
  const all = await getPartners();
  const found = all.filter((partner) => wanted.includes(first(partner.name)));
  return found.length ? found : all;
}

export type Client = { name: string; category: ClientCategory; tag: string };

const readClients = reader("clients", [] as Client[], async (db) => {
  const rows = await ask<{ name: string; category: string; tag: string | null }[]>(
    db
      .from("clients")
      .select("name, category, tag")
      .eq("status", "published")
      .order("sort_order")
      .order("name"),
  );
  return rows.map((row) => ({
    name: row.name,
    category: row.category as ClientCategory,
    tag: row.tag ?? "",
  }));
});

export const getClients = cache(
  async (): Promise<Client[]> =>
    (await fromDashboard("content.clients_source", readClients)) ?? builtInClients,
);

export type Metric = { value: string; label: string; note: string };

/** Homepage sections whose key starts with "stat-": heading is the number, text is its label. */
const readMetrics = reader("stats", [] as Metric[], async (db) => {
  const rows = await ask<
    { heading: string | null; body: string | null; data: Record<string, unknown> | null }[]
  >(
    db
      .from("page_sections")
      .select("heading, body, data, pages!inner(slug)")
      .eq("pages.slug", "/")
      .eq("status", "published")
      .like("key", "stat-%")
      .order("sort_order")
      .order("key"),
  );
  return rows
    .filter((row) => row.heading && row.body)
    .map((row) => ({
      value: row.heading!,
      label: row.body!,
      note: typeof row.data?.["note"] === "string" ? (row.data["note"] as string) : "",
    }));
});

export const getMetrics = cache(
  async (): Promise<Metric[]> =>
    (await fromDashboard("content.stats_source", readMetrics)) ?? builtInMetrics,
);

export type Faq = { question: string; answer: string };

const readFaqs = reader("faqs", [] as (Faq & { page: string })[], async (db) => {
  const rows = await ask<{ page_slug: string; question: string; answer: string }[]>(
    db
      .from("faqs")
      .select("page_slug, question, answer")
      .eq("status", "published")
      .order("sort_order")
      .order("question"),
  );
  return rows.map((row) => ({ page: row.page_slug, question: row.question, answer: row.answer }));
});

/** The questions of one page: the dashboard's where it has any, otherwise the built-in ones. */
export async function getFaqs(page: string, builtIn: readonly Faq[]): Promise<Faq[]> {
  const rows = await fromDashboard("content.faqs_source", async () =>
    (await readFaqs()).filter((faq) => faq.page === page),
  );
  if (rows) return rows.map(({ question, answer }) => ({ question, answer }));
  const contact = await getContact();
  return builtIn.map(({ question, answer }) => ({
    question: localise(question, contact, BUILT_IN_CONTACT),
    answer: localise(answer, contact, BUILT_IN_CONTACT),
  }));
}
