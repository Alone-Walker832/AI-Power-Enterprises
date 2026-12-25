/** Unit tests for the dashboard's pure rules. No build, database or network needed. */
import assert from "node:assert/strict";
import test from "node:test";
import { parseFields } from "../src/lib/admin/fields.ts";
import {
  addDays,
  dayStart,
  formatAmount,
  fromPakistanInput,
  isDay,
  licenseState,
  toPakistanInput,
} from "../src/lib/admin/format.ts";
import { IMAGE_MAX_BYTES, imageProblem, sniffImage } from "../src/lib/admin/image-rules.ts";
import {
  mailtoHref,
  pageNumber,
  searchFilter,
  slugify,
  whatsappNumber,
} from "../src/lib/admin/text.ts";
import { catalogGroup, fromBuiltIn, fromRow, mergeCatalog, toRow } from "../src/lib/catalog-map.ts";
import { allServers } from "../src/data/servers/source.ts";

const form = (values) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

test("slugs are plain lowercase words", () => {
  assert.equal(slugify("Dell PowerEdge R750xs"), "dell-poweredge-r750xs");
  assert.equal(slugify("  Café & Gen10+ / 2U "), "cafe-and-gen10-plus-2u");
  assert.equal(slugify("سرور"), "");
  assert.equal(slugify("a".repeat(150)).length, 100);
});

test("search text cannot add filters or wildcards", () => {
  assert.equal(searchFilter(["name"], "   "), null);
  assert.equal(searchFilter(["name"], "r750"), 'name.ilike."%r750%"');
  assert.equal(
    searchFilter(["a", "b"], "x,id.eq.1)"),
    'a.ilike."%x,id.eq.1)%",b.ilike."%x,id.eq.1)%"',
  );
  assert.equal(searchFilter(["a"], '50%_"'), 'a.ilike."%50\\\\%\\\\_\\"%"');
});

test("page numbers fall back to the first page", () => {
  for (const bad of [undefined, "0", "-2", "1.5", "abc", "1e9"]) assert.equal(pageNumber(bad), 1);
  assert.equal(pageNumber("3"), 3);
});

test("phone numbers become WhatsApp numbers", () => {
  assert.equal(whatsappNumber("0300-1234567"), "923001234567");
  assert.equal(whatsappNumber("+92 300 1234567"), "923001234567");
  assert.equal(whatsappNumber("0092 300 1234567"), "923001234567");
  assert.equal(whatsappNumber("3001234567"), "923001234567");
  assert.equal(whatsappNumber("123"), null);
  assert.equal(whatsappNumber(null), null);
});

test("mail links take one plain address only", () => {
  assert.match(
    mailtoHref("a@b.pk", "Hi there", "x&y"),
    /^mailto:a@b\.pk\?subject=Hi%20there&body=x%26y$/,
  );
  assert.equal(mailtoHref("a@b.pk?bcc=c@d.pk", "s", "b"), null);
  assert.equal(mailtoHref("", "s", "b"), null);
});

test("dates are Pakistan time", () => {
  assert.equal(fromPakistanInput("2026-03-01T05:00"), "2026-03-01T00:00:00.000Z");
  assert.equal(toPakistanInput("2026-03-01T00:00:00Z"), "2026-03-01T05:00");
  assert.equal(fromPakistanInput("nonsense"), null);
  assert.equal(addDays("2026-12-28", 7), "2027-01-04");
  assert.equal(isDay("2026-02-30"), false);
  assert.equal(isDay("2028-02-29"), true);
  assert.equal(dayStart("2026-01-01"), "2026-01-01T00:00:00+05:00");
  assert.equal(formatAmount(null), "Not set");
  assert.equal(formatAmount(0), "PKR 0");
});

test("license state follows the dates", () => {
  const on = "2026-06-01";
  assert.equal(licenseState("active", "2026-05-31", on), "expired");
  assert.equal(licenseState("active", "2026-06-01", on), "expiring");
  assert.equal(licenseState("active", "2026-06-08", on), "expiring");
  assert.equal(licenseState("active", "2026-06-09", on), "active");
  assert.equal(licenseState("expired", null, on), "active");
  assert.equal(licenseState("revoked", "2030-01-01", on), "revoked");
});

test("images are judged by their bytes", () => {
  const bytes = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));
  assert.equal(sniffImage(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), "image/jpeg");
  assert.equal(sniffImage(bytes("\x89PNG\r\n\x1a\n....")), "image/png");
  assert.equal(sniffImage(bytes("RIFF....WEBPVP8 ")), "image/webp");
  assert.equal(sniffImage(bytes("\0\0\0\x1cftypavif\0\0\0\0avifmif1")), "image/avif");
  assert.equal(sniffImage(bytes("\0\0\0\x18ftypheic\0\0\0\0heicmif1")), null);
  assert.equal(sniffImage(bytes("<svg onload=alert(1)>")), null);
  assert.equal(sniffImage(new Uint8Array()), null);
  assert.equal(imageProblem("image/png", IMAGE_MAX_BYTES), null);
  assert.ok(imageProblem("image/png", IMAGE_MAX_BYTES + 1));
  assert.ok(imageProblem("image/svg+xml", 10));
  assert.ok(imageProblem("image/png", 0));
  assert.ok(imageProblem("toString", 10));
});

test("form values are checked on the server", () => {
  const fields = [
    { name: "name", label: "Name", kind: "text", required: true },
    { name: "slug", label: "Address", kind: "slug", slugFrom: "name" },
    { name: "stock", label: "Stock", kind: "integer" },
    { name: "status", label: "Status", kind: "select", options: [{ value: "draft", label: "D" }] },
    { name: "category_id", label: "Category", kind: "select", source: "categories:server" },
    { name: "featured", label: "Featured", kind: "checkbox" },
    { name: "specs", label: "Specs", kind: "specs" },
    { name: "href", label: "Link", kind: "path" },
    { name: "site", label: "Website", kind: "url" },
  ];
  const good = parseFields(
    fields,
    form({ name: "R750 XS", specs: '[{"label":"PSU","value":"800W"},{"label":"","value":""}]' }),
  );
  assert.deepEqual(good.errors, {});
  assert.equal(good.values.slug, "r750-xs");
  assert.equal(good.values.stock, null);
  assert.equal(good.values.featured, false);
  assert.deepEqual(good.values.specs, [{ label: "PSU", value: "800W" }]);

  const bad = parseFields(
    fields,
    form({
      name: "",
      stock: "-1",
      status: "published",
      category_id: "1 or 1=1",
      specs: "{}",
      href: "//evil.example",
      site: "javascript:alert(1)",
    }),
  );
  assert.deepEqual(Object.keys(bad.errors).sort(), [
    "category_id",
    "href",
    "name",
    "site",
    "slug",
    "specs",
    "status",
    "stock",
  ]);
});

const row = {
  slug: "r750",
  brand: "dell",
  model: "Dell PowerEdge R750",
  short_model: null,
  generation: null,
  generation_year: null,
  form_factor: "1U",
  category: null,
  tagline: null,
  description: null,
  cpu: null,
  sockets: null,
  ram: null,
  dimm_slots: null,
  storage: null,
  raid: "",
  idrac: null,
  condition: null,
  stock: null,
  specs: [{ label: "PSU", value: "" }, null],
  highlights: null,
  use_cases: null,
  featured: false,
  seo_title: null,
  seo_description: null,
  server_images: [
    { path: "b.jpg", alt: "", sort_order: 1 },
    { path: "a.jpg", alt: "Front", sort_order: 0 },
  ],
};

test("database rows become catalog entries without invented values", () => {
  const server = fromRow(row, (path) => `/img/${path}`);
  assert.equal(server.shortModel, row.model);
  assert.equal(server.raid, null);
  assert.equal(server.stock, null);
  assert.deepEqual(server.specs, []);
  assert.deepEqual(server.gallery, [
    { src: "/img/a.jpg", alt: "Front" },
    { src: "/img/b.jpg", alt: "Dell PowerEdge R750 photo 2" },
  ]);
  assert.equal(fromRow({ ...row, brand: "other" }, String), null);
  assert.equal(catalogGroup("dell", null, "4U"), "4u");
  assert.equal(catalogGroup("dell", "made-up", null), "2u");
});

test("merged mode replaces by address and appends the rest", () => {
  const a = { slug: "a", model: "built-in a" };
  const b = { slug: "b", model: "built-in b" };
  const merged = mergeCatalog([a, b], [{ slug: "c" }, { slug: "a", model: "stored a" }]);
  assert.deepEqual(
    merged.map((server) => `${server.slug}:${server.model ?? ""}`),
    ["a:stored a", "b:built-in b", "c:"],
  );
});

test("importing a built-in server and reading it back changes nothing the page shows", () => {
  for (const [index, source] of allServers.entries()) {
    const server = fromBuiltIn(source);
    const row = toRow(server, index);
    assert.equal(row.status, "published");
    assert.ok(!("stock" in row) && !("server_images" in row));
    assert.deepEqual(fromRow({ ...row, stock: null }, String), server);
  }
});
