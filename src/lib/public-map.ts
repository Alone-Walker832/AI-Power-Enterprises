/**
 * Pure rules of the public pages: availability, product search and sorting, contact details, blog
 * text and the "add this after sign-in" note. No framework imports: unit tests load this directly.
 */
import { whatsappNumber } from "./admin/text.ts";

export type Image = { src: string; alt: string };
export type CategoryRef = { slug: string; name: string };

// ── Availability ─────────────────────────────────────────────────────

/** Matches the dashboard's inventory alert: fewer than this many is "low". */
export const LOW_STOCK = 5;

export type StockTone = "in" | "low" | "out" | "ask";

export function stockState(stock: number | null): { tone: StockTone; label: string } {
  if (stock === null) return { tone: "ask", label: "Availability on request" };
  if (stock <= 0) return { tone: "out", label: "Out of stock" };
  if (stock < LOW_STOCK) return { tone: "low", label: "Low stock" };
  return { tone: "in", label: "In stock" };
}

/** The most of one item a visitor can ask for. Uncounted stock is not a limit. */
export const maxQuantity = (stock: number | null) =>
  stock === null ? 1000 : Math.min(Math.max(stock, 0), 1000);

// ── Product listing ──────────────────────────────────────────────────

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  sku: string;
  summary: string;
  stock: number | null;
  featured: boolean;
  createdAt: string;
  category: CategoryRef | null;
  image: Image | null;
};

/** There is deliberately no price sort: the site shows no prices. */
export const PRODUCT_SORTS = [
  { value: "featured", label: "Featured first" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name (A to Z)" },
  { value: "stock", label: "Stock (most first)" },
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number]["value"];

export type ProductQuery = { q: string; category: string; sort: ProductSort };

const first = (value: unknown) => String((Array.isArray(value) ? value[0] : value) ?? "");

export function productQuery(params: Record<string, unknown>): ProductQuery {
  const sort = first(params["sort"]);
  return {
    q: first(params["q"]).trim().slice(0, 100),
    category: first(params["category"]).slice(0, 100),
    sort: PRODUCT_SORTS.some((s) => s.value === sort) ? (sort as ProductSort) : "featured",
  };
}

/** `products` arrive in the owner's order (sort order, then name); "featured" keeps it. */
export function filterProducts<T extends ProductSummary>(products: T[], query: ProductQuery): T[] {
  const words = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = products.filter((product) => {
    if (query.category && product.category?.slug !== query.category) return false;
    const text = `${product.name} ${product.brand} ${product.sku} ${product.summary}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const compare: Record<ProductSort, (a: T, b: T) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured),
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    name: (a, b) => a.name.localeCompare(b.name, "en", { numeric: true }),
    stock: (a, b) => (b.stock ?? -1) - (a.stock ?? -1),
  };
  return [...found].sort(compare[query.sort]);
}

/** The categories that have something to show, with how many. */
export function categoriesOf(items: { category: CategoryRef | null }[]) {
  const found = new Map<string, CategoryRef & { count: number }>();
  for (const { category } of items) {
    if (!category) continue;
    const entry = found.get(category.slug) ?? { ...category, count: 0 };
    entry.count += 1;
    found.set(category.slug, entry);
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// ── Contact details ──────────────────────────────────────────────────

export type ContactValues = {
  phone: string;
  whatsapp: string;
  emailInfo: string;
  emailSales: string;
  address: string;
  hours: string;
};

export type Contact = ContactValues & { telHref: string; whatsappHref: string };

const CONTACT_KEYS: Record<keyof ContactValues, string> = {
  phone: "company.phone",
  whatsapp: "company.whatsapp",
  emailInfo: "company.email_info",
  emailSales: "company.email_sales",
  address: "company.address",
  hours: "company.hours",
};

/** The dashboard's value where one is saved, otherwise the one built into the website. */
export function contactFrom(
  settings: Record<string, unknown>,
  fallback: ContactValues,
  message: string,
): Contact {
  const values = { ...fallback };
  for (const [field, key] of Object.entries(CONTACT_KEYS) as [keyof ContactValues, string][]) {
    const stored = settings[key];
    if (typeof stored === "string" && stored.trim()) values[field] = stored.trim();
  }
  const phone = whatsappNumber(values.phone) ?? whatsappNumber(fallback.phone);
  const chat = whatsappNumber(values.whatsapp) ?? whatsappNumber(fallback.whatsapp);
  return {
    ...values,
    telHref: `tel:+${phone}`,
    whatsappHref: `https://wa.me/${chat}?text=${encodeURIComponent(message)}`,
  };
}

// ── Blog text ────────────────────────────────────────────────────────

export type Block =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "paragraph"; text: string };

/**
 * The post body is plain text: a blank line starts a paragraph, "## " and "### " are headings and
 * lines starting with "- " are a list. It is never treated as HTML.
 */
export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    if (list.length) blocks.push({ kind: "list", items: list });
    paragraph = [];
    list = [];
  };
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const item = /^[-*]\s+(.+)$/.exec(line);
    if (!line) flush();
    else if (heading) {
      flush();
      // The post title is the page's only H1.
      blocks.push({ kind: "heading", level: heading[1]!.length === 3 ? 3 : 2, text: heading[2]! });
    } else if (item) {
      if (paragraph.length) flush();
      list.push(item[1]!);
    } else {
      if (list.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

// ── "Add this after sign-in" ─────────────────────────────────────────

export type Intent = { action: "cart" | "wishlist"; quantity: number };

export function parseIntent(search: string): Intent | null {
  const params = new URLSearchParams(search);
  const action = params.get("intent");
  if (action !== "cart" && action !== "wishlist") return null;
  const quantity = Number(params.get("qty") ?? 1);
  return {
    action,
    quantity: Number.isInteger(quantity) ? Math.min(Math.max(quantity, 1), 1000) : 1,
  };
}

/** Where to send a visitor to sign in, so that they come back to the item they chose. */
export function signInHref(path: string, intent: Intent) {
  const next = `${path}?intent=${intent.action}&qty=${intent.quantity}`;
  return `/login?next=${encodeURIComponent(next)}`;
}

// ── "Request Quote / Discuss Price" ──────────────────────────────────

/** The contact form, told which item was being looked at and on which page. */
export const quoteHref = (name: string, path: string) =>
  `/contact?quote=${encodeURIComponent(name)}&page=${encodeURIComponent(path)}#request`;

/** The same words for the contact form and for WhatsApp. */
export const quoteMessage = (name: string, pageUrl?: string) =>
  [
    `I would like a quotation for ${name}. Please contact me to discuss price and availability.`,
    ...(pageUrl ? [`Page: ${pageUrl}`] : []),
  ].join("\n");

/** A path of this website. Anything else from the address bar is ignored. */
const SITE_PATH = /^\/(?!\/)[A-Za-z0-9\-._~%/]{0,200}$/;

/**
 * What the contact form's message starts with, read from its address. Empty when the address
 * names no item. `server` and `service` are older links that may still be bookmarked.
 */
export function contactPrefill(search: string, origin: string): string {
  const params = new URLSearchParams(search);
  const read = (name: string) => (params.get(name) ?? "").replace(/\s+/g, " ").trim().slice(0, 150);
  const quote = read("quote");
  const page = params.get("page") ?? "";
  if (quote) return quoteMessage(quote, SITE_PATH.test(page) ? `${origin}${page}` : undefined);
  const server = read("server");
  if (server)
    return `I am interested in the ${server}. Please share availability and deployment details.`;
  const service = read("service");
  if (service) {
    return `I would like to book the service: ${service}. Please contact me about the scope and timing.`;
  }
  return "";
}

/**
 * The website's own texts mention the phone, emails and address. Wherever the owner has saved a
 * different value in Settings, the text shows that one.
 */
export function localise(text: string, contact: ContactValues, builtIn: ContactValues): string {
  const fields = Object.keys(CONTACT_KEYS) as (keyof ContactValues)[];
  // Longest first, so a value that contains another is replaced whole.
  return fields
    .filter((field) => builtIn[field] !== contact[field])
    .sort((a, b) => builtIn[b].length - builtIn[a].length)
    .reduce((result, field) => result.replaceAll(builtIn[field], () => contact[field]), text);
}

/** A WhatsApp chat with the company, with this message already typed. */
export const whatsappWith = (contact: Pick<Contact, "whatsappHref">, message: string) =>
  `${contact.whatsappHref.split("?")[0]}?text=${encodeURIComponent(message)}`;
