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
import {
  contactPrefill,
  quoteHref,
  contactFrom,
  localise,
  whatsappWith,
  filterProducts,
  maxQuantity,
  parseBody,
  parseIntent,
  productQuery,
  signInHref,
  stockState,
} from "../src/lib/public-map.ts";
import { nextFromEmail, safeNextPath } from "../src/lib/auth/redirects.ts";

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

const product = (name, more = {}) => ({
  id: name,
  slug: name.toLowerCase(),
  name,
  brand: "",
  sku: "",
  summary: "",
  stock: null,
  featured: false,
  createdAt: "2026-01-01T00:00:00Z",
  category: null,
  image: null,
  ...more,
});

test("availability is shown without numbers", () => {
  assert.equal(stockState(null).label, "Availability on request");
  assert.equal(stockState(0).tone, "out");
  assert.equal(stockState(4).tone, "low");
  assert.equal(stockState(5).tone, "in");
  assert.equal(maxQuantity(0), 0);
  assert.equal(maxQuantity(3), 3);
  assert.equal(maxQuantity(null), 1000);
});

test("products are searched, filtered and ordered without any price", () => {
  const list = [
    product("Switch 10", { brand: "Cisco", category: { slug: "net", name: "Network" } }),
    product("Switch 9", { brand: "HPE", stock: 2, createdAt: "2026-03-01T00:00:00Z" }),
    product("Firewall", { featured: true, stock: 9, sku: "FW-1" }),
  ];
  const names = (query) => filterProducts(list, productQuery(query)).map((p) => p.name);
  assert.deepEqual(names({}), ["Firewall", "Switch 10", "Switch 9"]);
  assert.deepEqual(names({ q: "switch cisco" }), ["Switch 10"]);
  assert.deepEqual(names({ q: "fw-1" }), ["Firewall"]);
  assert.deepEqual(names({ category: "net" }), ["Switch 10"]);
  assert.deepEqual(names({ sort: "name" }), ["Firewall", "Switch 9", "Switch 10"]);
  assert.deepEqual(names({ sort: "newest" })[0], "Switch 9");
  assert.deepEqual(names({ sort: "stock" }), ["Firewall", "Switch 9", "Switch 10"]);
  assert.equal(productQuery({ sort: "price" }).sort, "featured");
  assert.equal(productQuery({ q: ["a", "b"] }).q, "a");
});

test("contact details fall back to the built-in ones", () => {
  const built = {
    phone: "+92 21 33382931",
    whatsapp: "+92 310 3059090",
    emailInfo: "info@example.com",
    emailSales: "sales@example.com",
    address: "Karachi",
    hours: "Mon - Sat",
  };
  const plain = contactFrom({}, built, "Hello there");
  assert.equal(plain.telHref, "tel:+922133382931");
  assert.equal(plain.whatsappHref, "https://wa.me/923103059090?text=Hello%20there");
  const changed = contactFrom(
    { "company.phone": "0300 1234567", "company.email_info": "  ", "company.hours": 5 },
    built,
    "Hi",
  );
  assert.equal(changed.phone, "0300 1234567");
  assert.equal(changed.telHref, "tel:+923001234567");
  assert.equal(changed.emailInfo, "info@example.com");
  assert.equal(changed.hours, "Mon - Sat");
});

test("blog text becomes headings, lists and paragraphs, never a second H1 or HTML", () => {
  assert.deepEqual(
    parseBody("# Top\nfirst line\nsame paragraph\n\n- one\n- two\n### Small\n<b>x</b>"),
    [
      { kind: "heading", level: 2, text: "Top" },
      { kind: "paragraph", text: "first line same paragraph" },
      { kind: "list", items: ["one", "two"] },
      { kind: "heading", level: 3, text: "Small" },
      { kind: "paragraph", text: "<b>x</b>" },
    ],
  );
  assert.deepEqual(parseBody(""), []);
});

test("the chosen item survives sign-in and cannot send the visitor elsewhere", () => {
  const href = signInHref("/products/switch", { action: "cart", quantity: 3 });
  const next = new URL(href, "http://x").searchParams.get("next");
  assert.equal(safeNextPath(next), "/products/switch?intent=cart&qty=3");
  assert.deepEqual(parseIntent("?intent=cart&qty=3"), { action: "cart", quantity: 3 });
  assert.deepEqual(parseIntent("?intent=wishlist&qty=abc"), { action: "wishlist", quantity: 1 });
  assert.deepEqual(parseIntent("?intent=cart&qty=99999"), { action: "cart", quantity: 1000 });
  assert.equal(parseIntent("?intent=delete"), null);
});

test("a quote request carries the item and its page into the contact form", () => {
  const href = quoteHref("Data & Backup", "/services/backup");
  assert.equal(href, "/contact?quote=Data%20%26%20Backup&page=%2Fservices%2Fbackup#request");
  const search = href.slice(href.indexOf("?"), href.indexOf("#"));
  const message = contactPrefill(search, "https://site.test");
  assert.match(message, /quotation for Data & Backup\./);
  assert.ok(message.endsWith("Page: https://site.test/services/backup"));
});

test("the contact form ignores a page that is not on this site", () => {
  for (const page of ["//evil.test", "https://evil.test", "/a b", "javascript:alert(1)"]) {
    const message = contactPrefill(
      `?quote=X&page=${encodeURIComponent(page)}`,
      "https://site.test",
    );
    assert.ok(!message.includes("Page:"), page);
  }
  assert.equal(contactPrefill("", "https://site.test"), "");
  assert.match(contactPrefill("?server=R750", "https://site.test"), /interested in the R750/);
  assert.match(contactPrefill("?service=CCTV", "https://site.test"), /book the service: CCTV/);
});

test("an emailed link returns only to a page of this site", () => {
  assert.equal(nextFromEmail("/products/switch?intent=cart"), "/products/switch?intent=cart");
  assert.equal(
    nextFromEmail("https://site.test/auth/callback?next=%2Fproducts%2Fa"),
    "/products/a",
  );
  assert.equal(nextFromEmail("https://evil.test/steal"), null);
  assert.equal(nextFromEmail("https://site.test/auth/callback?next=//evil.test"), null);
  assert.equal(nextFromEmail("//evil.test"), null);
  assert.equal(nextFromEmail(""), null);
  assert.equal(nextFromEmail(undefined), null);
});

test("built-in texts show the contact details saved in Settings", () => {
  const builtIn = {
    phone: "+92 21 111",
    whatsapp: "+92 300 222",
    emailInfo: "info@a.test",
    emailSales: "sales@a.test",
    address: "Old address",
    hours: "9-5",
  };
  const saved = { ...builtIn, phone: "+92 21 999", address: "New $1 address" };
  assert.equal(
    localise("Call +92 21 111 or visit Old address. Call +92 21 111.", saved, builtIn),
    "Call +92 21 999 or visit New $1 address. Call +92 21 999.",
  );
  assert.equal(
    localise("Nothing changes: info@a.test", saved, builtIn),
    "Nothing changes: info@a.test",
  );
  assert.equal(
    whatsappWith({ whatsappHref: "https://wa.me/923002222222?text=Hello" }, "A & B"),
    "https://wa.me/923002222222?text=A%20%26%20B",
  );
});

test("an order step says what is still missing", async () => {
  const { blockedReason } = await import("../src/lib/admin/order-status.ts");
  const order = {
    status: "approved",
    agreedAmount: null,
    paymentMethod: "bank_transfer",
    paymentVerified: false,
  };
  assert.match(blockedReason(order, "payment_pending"), /agreed amount/);
  assert.equal(blockedReason(order, "cancelled"), null);
  const priced = { ...order, agreedAmount: 100 };
  assert.match(blockedReason(priced, "processing"), /Cash on Delivery/);
  assert.equal(blockedReason({ ...priced, paymentMethod: "cash_on_delivery" }, "processing"), null);
  assert.match(blockedReason({ ...priced, status: "payment_pending" }, "paid"), /verified/);
});

test("no amount is shown until one is recorded, and refusals are explained", async () => {
  const { amountText, placeOrderError, ORDER_NUMBER } = await import("../src/lib/orders/shared.ts");
  assert.equal(amountText(null), "Price to be discussed");
  assert.match(amountText("2500.5"), /^PKR 2,500\.5$/);
  assert.match(placeOrderError("not_enough_stock: Switch 24"), /Switch 24/);
  assert.match(placeOrderError("duplicate key value violates something"), /Nothing was saved/);
  assert.ok(ORDER_NUMBER.test("AIPE-2612-00001"));
  assert.ok(!ORDER_NUMBER.test("../AIPE-2612-00001"));
});

test("the checkout form takes contact details and a payment method only", async () => {
  const { checkoutSchema, CHECKOUT_FIELDS } = await import("../src/lib/orders/schema.ts");
  assert.ok(!CHECKOUT_FIELDS.some((name) => /amount|status|number|coupon|currency/.test(name)));
  const good = {
    name: "Test Buyer",
    email: "Buyer@Example.com",
    phone: "0300 1234567",
    company: "",
    address: "House 1, Street 2",
    city: "Karachi",
    note: "",
    payment_method: "easypaisa",
  };
  const parsed = checkoutSchema.parse({ ...good, agreed_amount: 1, status: "paid" });
  assert.equal(parsed.email, "buyer@example.com");
  assert.ok(!("agreed_amount" in parsed) && !("status" in parsed));
  assert.ok(!checkoutSchema.safeParse({ ...good, payment_method: "card" }).success);
  assert.ok(!checkoutSchema.safeParse({ ...good, address: "x" }).success);
});

test("a PDF is offered only for text its fonts can write", async () => {
  const { fitsPdfFont } = await import("../src/lib/orders/shared.ts");
  assert.ok(fitsPdfFont(["Dell PowerEdge R740 — 2U", "24\u2011port switch\nsecond line", null]));
  assert.ok(!fitsPdfFont(["محمد علی"]));
});

test("a coupon value and code are read correctly", async () => {
  const { parseFields } = await import("../src/lib/admin/fields.ts");
  const data = new FormData();
  data.set("code", "welcome10");
  data.set("discount_value", "10.5");
  const fields = [
    { name: "code", label: "Code", kind: "text", upper: true },
    { name: "discount_value", label: "Value", kind: "decimal" },
  ];
  assert.deepEqual(parseFields(fields, data).values, { code: "WELCOME10", discount_value: 10.5 });
  data.set("discount_value", "-3");
  assert.ok(parseFields(fields, data).errors.discount_value);
});

test("total spent counts only verified money", async () => {
  const { totalSpent } = await import("../src/lib/dashboard/shared.ts");
  const order = (status, agreed_amount, payment_method = "bank_transfer", currency = "PKR") => ({
    status,
    agreed_amount,
    payment_method,
    currency,
  });
  assert.deepEqual(totalSpent([]), []);
  // Agreed but not paid, cancelled, or cash still to be collected: nothing is shown.
  assert.deepEqual(
    totalSpent([
      order("approved", 100),
      order("payment_pending", 100),
      order("cancelled", 100),
      order("processing", 100, "cash_on_delivery"),
      order("completed", null),
    ]),
    [],
  );
  assert.deepEqual(
    totalSpent([
      order("paid", "100.50"),
      order("completed", 200),
      order("processing", 50),
      order("completed", 5, "bank_transfer", "USD"),
    ]),
    [
      { currency: "PKR", amount: 350.5 },
      { currency: "USD", amount: 5 },
    ],
  );
});

test("licenses say when they end, and the nearest one is found", async () => {
  const { expiryText, licenseSummary, daysBetween } =
    await import("../src/lib/dashboard/shared.ts");
  const on = "2026-12-26";
  assert.equal(daysBetween(on, "2027-01-02"), 7);
  assert.equal(expiryText("expiring", on, on), "Expires today");
  assert.equal(expiryText("expiring", "2026-12-27", on), "Expires tomorrow");
  assert.equal(expiryText("active", "2027-01-05", on), "Expires in 10 days");
  assert.equal(expiryText("expired", "2026-12-20", on), "Expired 6 days ago");
  assert.equal(expiryText("revoked", "2027-01-05", on), "Revoked");
  assert.equal(expiryText("active", null, on), "No end date");

  const summary = licenseSummary(
    [
      { status: "active", expires_on: "2027-06-01" },
      { status: "active", expires_on: "2026-12-30" },
      { status: "active", expires_on: "2026-12-01" },
      { status: "revoked", expires_on: "2026-12-27" },
      { status: "active", expires_on: null },
    ],
    on,
  );
  assert.equal(summary.active, 3);
  assert.equal(summary.nearest.expires_on, "2026-12-30");
  assert.ok(summary.nearestIsSoon);
  assert.equal(licenseSummary([], on).nearest, null);
  assert.ok(!licenseSummary([], on).nearestIsSoon);
});

test("a notice only ever leads to the account, and errors stay readable", async () => {
  const { accountLink, noticeTarget, supportError } =
    await import("../src/lib/dashboard/shared.ts");
  assert.equal(accountLink("/dashboard/support/TKT-000001"), "/dashboard/support/TKT-000001");
  for (const bad of [null, "//evil.example", "/admin", "/dashboard?x=1", "https://evil.example"]) {
    assert.equal(accountLink(bad), null, String(bad));
  }
  assert.equal(noticeTarget({ ticket_id: "t", license_id: null, order_id: "o" }), "tickets/t");
  assert.equal(noticeTarget({ ticket_id: null, license_id: "l", order_id: "o" }), "licenses/l");
  assert.equal(noticeTarget({ ticket_id: null, license_id: null, order_id: null }), null);
  assert.match(supportError("too_many_tickets"), /several tickets/);
  assert.match(supportError("too_many_replies"), /few minutes/);
  assert.match(supportError("secret internal message"), /did not work/);
});

test("ticket forms accept only what the database accepts", async () => {
  const { ticketSchema, replySchema } = await import("../src/lib/dashboard/schema.ts");
  const good = { subject: "Server down", priority: "high", description: "It stopped responding." };
  assert.ok(ticketSchema.safeParse(good).success);
  assert.ok(!ticketSchema.safeParse({ ...good, priority: "urgent" }).success);
  assert.ok(!ticketSchema.safeParse({ ...good, subject: "ab" }).success);
  assert.ok(!ticketSchema.safeParse({ ...good, description: "short" }).success);
  assert.ok(!ticketSchema.safeParse({ ...good, status: "closed" }).data?.status);
  assert.ok(!replySchema.safeParse({ body: "   " }).success);
});
