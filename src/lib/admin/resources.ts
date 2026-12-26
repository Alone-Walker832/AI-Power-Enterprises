/**
 * The content types the dashboard edits. Each entry drives its list page, its form, the server's
 * validation and which public pages are refreshed after a change. Tables, columns and buckets
 * come only from here, never from the request.
 */
import "server-only";
import { clientCategories } from "@/data/companyData";
import type { FieldDef, Option, SectionDef } from "./fields.ts";

export type ResourceKey =
  | "products"
  | "servers"
  | "services"
  | "categories"
  | "blog"
  | "partners"
  | "clients"
  | "faqs"
  | "sections"
  | "licenses"
  | "coupons";

export type ColumnKind = "title" | "text" | "status" | "stock" | "yesno" | "date" | "datetime";

export interface Column {
  key: string;
  label: string;
  kind?: ColumnKind;
}

export interface Filter {
  name: string;
  label: string;
  column: string;
  options?: Option[];
  source?: FieldDef["source"];
}

export interface Resource {
  key: ResourceKey;
  table: string;
  singular: string;
  plural: string;
  description: string;
  sections: SectionDef[];
  select: string;
  columns: Column[];
  search: string[];
  filters: Filter[];
  order: { column: string; ascending: boolean }[];
  /** Name of one row, for headings and confirmations. */
  titleColumn: string;
  gallery?: { table: "product_images" | "server_images"; parent: "product_id" | "server_id" };
  /** A single picture held in a column of the row itself. */
  cover?: { column: string; altColumn?: string; label: string };
  bucket?: "product-images" | "server-images" | "service-images" | "blog-images" | "site-images";
  stock?: "product" | "server";
  /** Offered next to delete, for rows that may be in use. */
  archivable?: boolean;
  /** Where its list lives, when that is not /console/<key>. */
  listPath?: string;
  /** Public pages that show this content. */
  publicPaths: (row: Record<string, unknown>) => string[];
}

export const STATUS_OPTIONS: Option[] = [
  { value: "draft", label: "Draft (hidden)" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived (hidden)" },
];

const options = (...values: string[]): Option[] => values.map((value) => ({ value, label: value }));

const status = (initial: "draft" | "published" = "draft"): FieldDef => ({
  name: "status",
  label: "Status",
  kind: "select",
  options: STATUS_OPTIONS,
  required: true,
  initial,
});
const sortOrder: FieldDef = {
  name: "sort_order",
  label: "Sort order",
  kind: "integer",
  blank: 0,
  initial: "0",
  help: "Lower numbers appear first.",
};
const featured: FieldDef = { name: "featured", label: "Featured", kind: "checkbox" };
const slug = (slugFrom: string): FieldDef => ({
  name: "slug",
  label: "Address (slug)",
  kind: "slug",
  slugFrom,
  help: "Filled from the name. Changing it later breaks old links.",
});
const seoFields: FieldDef[] = [
  { name: "seo_title", label: "Search title", kind: "text", max: 70, help: "Up to 70 characters." },
  {
    name: "seo_description",
    label: "Search description",
    kind: "textarea",
    max: 170,
    rows: 2,
    wide: true,
    help: "Up to 170 characters.",
  },
];
const keywords: FieldDef = {
  name: "seo_keywords",
  label: "Search keywords",
  kind: "lines",
  blank: null,
  max: 30,
  rows: 3,
  wide: true,
  help: "One per line.",
};

const statusFilter: Filter = {
  name: "status",
  label: "Status",
  column: "status",
  options: STATUS_OPTIONS,
};
const bySortThenName = (name: string) => [
  { column: "sort_order", ascending: true },
  { column: name, ascending: true },
];

export const FAQ_PAGES = [
  "/",
  "/about",
  "/services",
  "/datacenter",
  "/servers",
  "/storage",
  "/networking",
  "/cctv",
  "/managed-services",
  "/sla",
  "/clients",
  "/contact",
];

export const SERVER_GROUPS: Option[] = [
  { value: "featured-2u", label: "Dell: featured 2U" },
  { value: "1u", label: "Dell: 1U rack" },
  { value: "2u", label: "Dell: 2U rack" },
  { value: "4u", label: "Dell: 4U rack" },
  { value: "dl380", label: "HPE: DL380 series" },
];

export const RESOURCES: Record<ResourceKey, Resource> = {
  products: {
    key: "products",
    table: "products",
    singular: "Product",
    plural: "Products",
    description: "Hardware and software you sell. Prices are never shown or stored.",
    select: "id, name, brand, sku, stock, featured, status, updated_at",
    columns: [
      { key: "name", label: "Name", kind: "title" },
      { key: "brand", label: "Brand" },
      { key: "sku", label: "SKU" },
      { key: "stock", label: "Stock", kind: "stock" },
      { key: "featured", label: "Featured", kind: "yesno" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["name", "brand", "sku", "slug"],
    filters: [
      { name: "category", label: "Category", column: "category_id", source: "categories:product" },
      statusFilter,
    ],
    order: bySortThenName("name"),
    titleColumn: "name",
    gallery: { table: "product_images", parent: "product_id" },
    bucket: "product-images",
    stock: "product",
    publicPaths: () => ["/", "/products"],
    sections: [
      {
        title: "Product",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 200 },
          slug("name"),
          {
            name: "category_id",
            label: "Category",
            kind: "select",
            source: "categories:product",
          },
          { name: "brand", label: "Brand", kind: "text", max: 80 },
          { name: "sku", label: "SKU", kind: "text", max: 80 },
          { name: "condition", label: "Condition", kind: "text", max: 80 },
          {
            name: "stock",
            label: "Stock",
            kind: "integer",
            help: "Leave empty if not counted. Every change is recorded.",
          },
          { name: "summary", label: "Summary", kind: "textarea", max: 400, rows: 2, wide: true },
          {
            name: "description",
            label: "Description",
            kind: "textarea",
            max: 8000,
            rows: 6,
            wide: true,
          },
          { name: "specs", label: "Specifications", kind: "specs", wide: true },
        ],
      },
      { title: "Publishing", fields: [status(), sortOrder, featured] },
      { title: "Search engines", fields: seoFields },
    ],
  },

  servers: {
    key: "servers",
    table: "servers",
    singular: "Server",
    plural: "Servers",
    description: "The server catalog. Empty fields stay hidden on the website.",
    select: "id, model, brand, form_factor, stock, featured, status, updated_at",
    columns: [
      { key: "model", label: "Model", kind: "title" },
      { key: "brand", label: "Brand" },
      { key: "form_factor", label: "Form factor" },
      { key: "stock", label: "Stock", kind: "stock" },
      { key: "featured", label: "Featured", kind: "yesno" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["model", "short_model", "slug", "generation"],
    filters: [
      {
        name: "brand",
        label: "Brand",
        column: "brand",
        options: [
          { value: "dell", label: "Dell" },
          { value: "hpe", label: "HPE" },
        ],
      },
      {
        name: "form",
        label: "Form factor",
        column: "form_factor",
        options: options("1U", "2U", "4U"),
      },
      statusFilter,
    ],
    order: bySortThenName("model"),
    titleColumn: "model",
    gallery: { table: "server_images", parent: "server_id" },
    bucket: "server-images",
    stock: "server",
    publicPaths: (row) => ["/servers", `/servers/${String(row["slug"])}`],
    sections: [
      {
        title: "Model",
        fields: [
          {
            name: "brand",
            label: "Brand",
            kind: "select",
            required: true,
            initial: "dell",
            options: [
              { value: "dell", label: "Dell" },
              { value: "hpe", label: "HPE" },
            ],
          },
          {
            name: "model",
            label: "Model",
            kind: "text",
            required: true,
            max: 200,
            placeholder: "Dell PowerEdge R740",
          },
          {
            name: "short_model",
            label: "Short model",
            kind: "text",
            max: 60,
            placeholder: "R740",
          },
          slug("model"),
          { name: "generation", label: "Generation", kind: "text", max: 40 },
          { name: "generation_year", label: "Generation years", kind: "text", max: 40 },
          {
            name: "form_factor",
            label: "Form factor",
            kind: "select",
            options: options("1U", "2U", "4U"),
          },
          {
            name: "category",
            label: "Catalog group",
            kind: "select",
            options: SERVER_GROUPS,
            help: "Empty: chosen from the brand and form factor.",
          },
          {
            name: "category_id",
            label: "Category",
            kind: "select",
            source: "categories:server",
          },
          { name: "tagline", label: "Tagline", kind: "text", max: 200, wide: true },
          {
            name: "description",
            label: "Description",
            kind: "textarea",
            max: 8000,
            rows: 4,
            wide: true,
          },
        ],
      },
      {
        title: "Hardware",
        fields: [
          { name: "cpu", label: "Processors (CPU)", kind: "text", max: 300, wide: true },
          { name: "sockets", label: "CPU sockets", kind: "integer", min: 1, maxValue: 64 },
          { name: "ram", label: "Maximum memory (RAM)", kind: "text", max: 200 },
          { name: "dimm_slots", label: "DIMM slots", kind: "integer", min: 1, maxValue: 512 },
          { name: "storage", label: "Drive configuration", kind: "text", max: 300 },
          { name: "raid", label: "RAID", kind: "text", max: 200 },
          { name: "idrac", label: "Remote management (iDRAC / iLO)", kind: "text", max: 200 },
          { name: "specs", label: "More specifications", kind: "specs", wide: true },
          {
            name: "highlights",
            label: "Highlights",
            kind: "lines",
            blank: null,
            rows: 5,
            wide: true,
            help: "One per line.",
          },
          {
            name: "use_cases",
            label: "Use cases",
            kind: "lines",
            blank: null,
            rows: 4,
            wide: true,
            help: "One per line.",
          },
        ],
      },
      {
        title: "Availability and publishing",
        fields: [
          { name: "condition", label: "Condition", kind: "text", max: 80 },
          {
            name: "stock",
            label: "Stock",
            kind: "integer",
            help: "Leave empty if not counted. Every change is recorded.",
          },
          status(),
          sortOrder,
          featured,
        ],
      },
      { title: "Search engines", fields: seoFields },
    ],
  },

  services: {
    key: "services",
    table: "services",
    singular: "Service",
    plural: "Services",
    description:
      "Services you offer. To show them on the website, switch the services page on in Settings.",
    select: "id, title, slug, featured, status, updated_at",
    columns: [
      { key: "title", label: "Title", kind: "title" },
      { key: "slug", label: "Slug" },
      { key: "featured", label: "Featured", kind: "yesno" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["title", "slug", "summary"],
    filters: [
      { name: "category", label: "Category", column: "category_id", source: "categories:service" },
      statusFilter,
    ],
    order: bySortThenName("title"),
    titleColumn: "title",
    cover: { column: "image_path", label: "Service image" },
    bucket: "service-images",
    publicPaths: () => ["/services", "/"],
    sections: [
      {
        title: "Service",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200 },
          { name: "short_title", label: "Short title", kind: "text", max: 60 },
          slug("title"),
          {
            name: "category_id",
            label: "Category",
            kind: "select",
            source: "categories:service",
          },
          { name: "href", label: "Page link", kind: "path", placeholder: "/datacenter" },
          {
            name: "duration",
            label: "Usual duration",
            kind: "text",
            max: 80,
            placeholder: "2-3 days",
            help: "Optional. Leave empty if it depends on the job.",
          },
          {
            name: "icon",
            label: "Icon name",
            kind: "text",
            max: 40,
            placeholder: "Server",
          },
          { name: "summary", label: "Summary", kind: "textarea", max: 400, rows: 2, wide: true },
          {
            name: "description",
            label: "Description",
            kind: "textarea",
            max: 8000,
            rows: 6,
            wide: true,
          },
          {
            name: "items",
            label: "What is included",
            kind: "lines",
            blank: null,
            rows: 5,
            wide: true,
            help: "One per line.",
          },
        ],
      },
      { title: "Publishing", fields: [status(), sortOrder, featured] },
      { title: "Search engines", fields: [...seoFields, keywords] },
    ],
  },

  categories: {
    key: "categories",
    table: "categories",
    singular: "Category",
    plural: "Categories",
    description: "Groups for products, servers, services and blog posts.",
    select: "id, name, kind, slug, sort_order, status, updated_at",
    columns: [
      { key: "name", label: "Name", kind: "title" },
      { key: "kind", label: "Type" },
      { key: "slug", label: "Slug" },
      { key: "sort_order", label: "Order" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["name", "slug"],
    filters: [
      {
        name: "kind",
        label: "Type",
        column: "kind",
        options: options("product", "server", "service", "blog"),
      },
      statusFilter,
    ],
    order: [{ column: "kind", ascending: true }, ...bySortThenName("name")],
    titleColumn: "name",
    archivable: true,
    publicPaths: () => ["/", "/services", "/servers"],
    sections: [
      {
        title: "Category",
        fields: [
          {
            name: "kind",
            label: "Type",
            kind: "select",
            required: true,
            initial: "product",
            options: options("product", "server", "service", "blog"),
          },
          { name: "name", label: "Name", kind: "text", required: true, max: 120 },
          slug("name"),
          {
            name: "parent_id",
            label: "Parent category",
            kind: "select",
            source: "categories:any",
            help: "Must be of the same type.",
          },
          {
            name: "description",
            label: "Description",
            kind: "textarea",
            max: 1000,
            rows: 3,
            wide: true,
          },
          status("published"),
          sortOrder,
        ],
      },
    ],
  },

  blog: {
    key: "blog",
    table: "blog_posts",
    singular: "Post",
    plural: "Blog",
    description: "Articles. A post is public once it is published and its date has passed.",
    select: "id, title, author_name, published_at, status, updated_at",
    columns: [
      { key: "title", label: "Title", kind: "title" },
      { key: "author_name", label: "Author" },
      { key: "published_at", label: "Publish date", kind: "datetime" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["title", "slug", "excerpt"],
    filters: [statusFilter],
    order: [{ column: "created_at", ascending: false }],
    titleColumn: "title",
    cover: { column: "cover_path", altColumn: "cover_alt", label: "Cover image" },
    bucket: "blog-images",
    publicPaths: () => ["/", "/blog"],
    sections: [
      {
        title: "Post",
        fields: [
          { name: "title", label: "Title", kind: "text", required: true, max: 200, wide: true },
          slug("title"),
          { name: "category_id", label: "Category", kind: "select", source: "categories:blog" },
          { name: "author_name", label: "Author name", kind: "text", max: 120 },
          { name: "excerpt", label: "Excerpt", kind: "textarea", max: 400, rows: 2, wide: true },
          {
            name: "body",
            label: "Body",
            kind: "textarea",
            max: 100_000,
            rows: 18,
            wide: true,
            blank: "",
          },
        ],
      },
      {
        title: "Publishing",
        fields: [
          status(),
          {
            name: "published_at",
            label: "Publish date (Pakistan time)",
            kind: "datetime",
            help: "Empty on a published post means now. A future date keeps it hidden until then.",
          },
        ],
      },
      { title: "Search engines", fields: [...seoFields, keywords] },
    ],
  },

  partners: {
    key: "partners",
    table: "partners",
    singular: "Partner",
    plural: "Partners",
    description: "Technology partners. Switch them on under Settings, Page content.",
    select: "id, name, focus, badge, sort_order, status, updated_at",
    columns: [
      { key: "name", label: "Name", kind: "title" },
      { key: "focus", label: "Focus" },
      { key: "badge", label: "Badge" },
      { key: "sort_order", label: "Order" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["name", "focus"],
    filters: [statusFilter],
    order: bySortThenName("name"),
    titleColumn: "name",
    cover: { column: "logo_path", label: "Logo" },
    bucket: "site-images",
    publicPaths: () => ["/clients", "/"],
    sections: [
      {
        title: "Partner",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 120 },
          { name: "focus", label: "Focus", kind: "text", max: 200 },
          { name: "badge", label: "Badge", kind: "text", max: 80 },
          { name: "website", label: "Website", kind: "url", placeholder: "https://" },
          status("published"),
          sortOrder,
        ],
      },
    ],
  },

  clients: {
    key: "clients",
    table: "clients",
    singular: "Client",
    plural: "Clients",
    description:
      "Client names you have permission to show. Switch them on under Settings, Page content.",
    select: "id, name, category, tag, sort_order, status, updated_at",
    columns: [
      { key: "name", label: "Name", kind: "title" },
      { key: "category", label: "Group" },
      { key: "tag", label: "Tag" },
      { key: "sort_order", label: "Order" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["name", "tag"],
    filters: [
      {
        name: "group",
        label: "Group",
        column: "category",
        options: clientCategories.map(({ id, label }) => ({ value: id, label })),
      },
      statusFilter,
    ],
    order: bySortThenName("name"),
    titleColumn: "name",
    cover: { column: "logo_path", label: "Logo" },
    bucket: "site-images",
    publicPaths: () => ["/clients", "/"],
    sections: [
      {
        title: "Client",
        fields: [
          { name: "name", label: "Name", kind: "text", required: true, max: 160 },
          {
            name: "category",
            label: "Group",
            kind: "select",
            required: true,
            options: clientCategories.map(({ id, label }) => ({ value: id, label })),
          },
          { name: "tag", label: "Tag", kind: "text", max: 80 },
          status("published"),
          sortOrder,
        ],
      },
    ],
  },

  faqs: {
    key: "faqs",
    table: "faqs",
    singular: "FAQ",
    plural: "FAQs",
    description:
      "Questions and answers for each page. Switch them on under Settings, Page content.",
    select: "id, question, page_slug, sort_order, status, updated_at",
    columns: [
      { key: "question", label: "Question", kind: "title" },
      { key: "page_slug", label: "Page" },
      { key: "sort_order", label: "Order" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["question", "answer"],
    filters: [
      { name: "page_of", label: "Page", column: "page_slug", options: options(...FAQ_PAGES) },
      statusFilter,
    ],
    order: [{ column: "page_slug", ascending: true }, ...bySortThenName("question")],
    titleColumn: "question",
    publicPaths: (row) => [String(row["page_slug"] ?? "/")],
    sections: [
      {
        title: "Question",
        fields: [
          {
            name: "page_slug",
            label: "Page",
            kind: "select",
            required: true,
            initial: "/",
            options: options(...FAQ_PAGES),
          },
          {
            name: "question",
            label: "Question",
            kind: "text",
            required: true,
            max: 300,
            wide: true,
          },
          {
            name: "answer",
            label: "Answer",
            kind: "textarea",
            required: true,
            max: 3000,
            rows: 5,
            wide: true,
          },
          status("published"),
          sortOrder,
        ],
      },
    ],
  },

  sections: {
    key: "sections",
    table: "page_sections",
    singular: "Homepage section",
    plural: "Homepage sections",
    description:
      "Homepage numbers: use a key starting with stat-, the number as heading and its label as text.",
    select: "id, key, heading, sort_order, status, updated_at, pages!inner(slug)",
    columns: [
      { key: "key", label: "Key", kind: "title" },
      { key: "heading", label: "Heading" },
      { key: "sort_order", label: "Order" },
      { key: "status", label: "Status", kind: "status" },
    ],
    search: ["key", "heading"],
    filters: [statusFilter],
    order: bySortThenName("key"),
    titleColumn: "key",
    publicPaths: () => ["/"],
    sections: [
      {
        title: "Section",
        fields: [
          {
            name: "key",
            label: "Key",
            kind: "slug",
            slugFrom: "heading",
            help: "A short internal name, for example hero or services.",
          },
          { name: "heading", label: "Heading", kind: "text", max: 200 },
          { name: "body", label: "Text", kind: "textarea", max: 8000, rows: 6, wide: true },
          {
            name: "data",
            label: "Extra data (JSON)",
            kind: "json",
            rows: 5,
            wide: true,
            help: "Optional. Leave empty unless you need it.",
          },
          status("published"),
          sortOrder,
        ],
      },
    ],
  },

  coupons: {
    key: "coupons",
    table: "coupons",
    singular: "Coupon",
    plural: "Coupons",
    description:
      "Kept for later. Checkout does not accept coupons, because no price is shown when an order is placed; apply an agreed discount to the agreed amount.",
    select: "id, code, discount_type, discount_value, ends_at, active, updated_at",
    columns: [
      { key: "code", label: "Code", kind: "title" },
      { key: "discount_type", label: "Type" },
      { key: "discount_value", label: "Value" },
      { key: "ends_at", label: "Ends", kind: "datetime" },
      { key: "active", label: "Active", kind: "yesno" },
    ],
    search: ["code", "description"],
    filters: [
      {
        name: "active",
        label: "Active",
        column: "active",
        options: [
          { value: "true", label: "Active" },
          { value: "false", label: "Switched off" },
        ],
      },
    ],
    order: [{ column: "code", ascending: true }],
    titleColumn: "code",
    publicPaths: () => [],
    sections: [
      {
        title: "Coupon",
        fields: [
          {
            name: "code",
            label: "Code",
            kind: "text",
            required: true,
            min: 3,
            max: 40,
            upper: true,
          },
          { name: "description", label: "Description", kind: "text", max: 300 },
          {
            name: "discount_type",
            label: "Discount type",
            kind: "select",
            required: true,
            initial: "percent",
            options: [
              { value: "percent", label: "Percent" },
              { value: "fixed", label: "Fixed amount" },
            ],
          },
          {
            name: "discount_value",
            label: "Value",
            kind: "decimal",
            required: true,
            help: "A percent up to 100, or an amount in PKR.",
          },
          { name: "starts_at", label: "Starts (Pakistan time)", kind: "datetime" },
          { name: "ends_at", label: "Ends (Pakistan time)", kind: "datetime" },
          { name: "max_uses", label: "Maximum uses", kind: "integer", min: 1 },
          { name: "active", label: "Active", kind: "checkbox", initial: true },
        ],
      },
    ],
  },

  licenses: {
    key: "licenses",
    table: "licenses",
    singular: "License",
    plural: "Licenses",
    description: "Software and support entitlements of your customers.",
    select: "id, product_name, expires_on, status, updated_at",
    columns: [{ key: "product_name", label: "Product", kind: "title" }],
    search: ["product_name", "vendor"],
    filters: [],
    order: [{ column: "expires_on", ascending: true }],
    titleColumn: "product_name",
    listPath: "sla",
    publicPaths: () => [],
    sections: [
      {
        title: "License",
        fields: [
          {
            name: "user_id",
            label: "Customer",
            kind: "select",
            source: "customers",
            required: true,
          },
          {
            name: "order_id",
            label: "Order",
            kind: "select",
            source: "orders",
            help: "Optional. It must be an order of the same customer.",
          },
          { name: "product_name", label: "Product", kind: "text", required: true, max: 200 },
          { name: "vendor", label: "Vendor", kind: "text", max: 120 },
          {
            name: "key_hint",
            label: "Key ending",
            kind: "text",
            max: 12,
            help: "Only the last few characters. Never store a full license key.",
          },
          { name: "seats", label: "Seats", kind: "integer", min: 1 },
          { name: "starts_on", label: "Starts on", kind: "date" },
          {
            name: "expires_on",
            label: "Expires on",
            kind: "date",
            help: "Required when the license belongs to an order.",
          },
          {
            name: "status",
            label: "Status",
            kind: "select",
            required: true,
            initial: "active",
            options: [
              { value: "active", label: "Active (expiry follows the date)" },
              { value: "revoked", label: "Revoked" },
            ],
          },
        ],
      },
    ],
  },
};

export const getResource = (key: unknown): Resource | null =>
  typeof key === "string" && Object.hasOwn(RESOURCES, key) ? RESOURCES[key as ResourceKey] : null;

export const allFields = (resource: Resource) => resource.sections.flatMap((s) => s.fields);

export const listHref = (home: string, resource: Resource) =>
  `${home}/${resource.listPath ?? resource.key}`;
