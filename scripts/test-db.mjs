/**
 * Runs supabase/master.sql in PGlite (PostgreSQL compiled to WebAssembly) and checks row level
 * security as a visitor, two customers and an admin. No Docker or server is needed.
 *
 * The Supabase parts the SQL relies on (roles, auth, storage, default grants) are recreated
 * below. This is a close stand-in, not Supabase itself: run the checks in
 * docs/PROJECT_PLAN.md on the real project too.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { NEXT_ORDER_STATUSES, ORDER_STATUSES } from "../src/lib/admin/order-status.ts";
import { allServers } from "../src/data/servers/source.ts";
import { fromBuiltIn, toRow } from "../src/lib/catalog-map.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const master = fs.readFileSync(path.join(ROOT, "supabase", "master.sql"), "utf8");

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema extensions;
  create schema auth;
  create schema storage;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}',
    email_confirmed_at timestamptz,
    last_sign_in_at timestamptz
  );
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
  -- Older projects grant everything on new public objects to visitors by default; the migrations
  -- must take it back. Newer ones grant nothing, so the server key gets no default here either:
  -- the migrations must state what it needs.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

const db = new PGlite({ extensions: { pg_trgm, pgcrypto } });
let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) passed += 1;
  else failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

const USERS = {
  alice: "00000000-0000-4000-8000-00000000000a",
  bob: "00000000-0000-4000-8000-00000000000b",
  admin: "00000000-0000-4000-8000-0000000000ad",
};
const visitor = { role: "anon", claims: {} };
const as = (name, aal = "aal1") => ({
  role: "authenticated",
  claims: { sub: USERS[name], role: "authenticated", aal },
});

/** Runs one statement as the given actor, the way the Data API would. */
async function run(actor, sql, params = []) {
  await db.exec("begin");
  try {
    await db.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(actor.claims),
    ]);
    await db.exec(`set local role ${actor.role}`);
    const result = await db.query(sql, params);
    await db.exec("commit");
    return { rows: result.rows, count: result.affectedRows ?? 0 };
  } catch (error) {
    await db.exec("rollback");
    return { error: error.message, rows: [], count: 0 };
  }
}
const count = async (actor, table, where = "true") => {
  const result = await run(actor, `select count(*)::int as n from public.${table} where ${where}`);
  return result.error ? "denied" : result.rows[0].n;
};
const refused = async (name, actor, sql, params) => {
  const result = await run(actor, sql, params);
  const nothing = result.count === 0 && result.rows.length === 0;
  check(name, Boolean(result.error) || nothing, "statement was accepted");
};
const allowed = async (name, actor, sql) => {
  const result = await run(actor, sql);
  check(name, !result.error, result.error);
  return result;
};

// ── master.sql: twice on an empty database ───────────────────────────
await db.exec(SUPABASE_STUB);
for (const attempt of [1, 2]) {
  try {
    await db.exec(master);
    check(`master.sql run ${attempt}`, true);
  } catch (error) {
    check(`master.sql run ${attempt}`, false, error.message);
    console.error(failures.join("\n"));
    process.exit(1);
  }
}

// The SQL creates structure only. All content is entered through the dashboard.
const tables = (
  await db.query("select tablename from pg_tables where schemaname = 'public' order by 1")
).rows.map((row) => row.tablename);
const filled = [];
for (const table of tables) {
  const { n } = (await db.query(`select count(*)::int as n from public.${table}`)).rows[0];
  if (n > 0) filled.push(`${table}=${n}`);
}
check("database starts empty", filled.length === 0, filled.join(", "));
console.log(`tables: ${tables.length}`);

// ── schema-wide rules ────────────────────────────────────────────────
const sql = async (query) => (await db.query(query)).rows;
const noRls = await sql(`select n.nspname || '.' || c.relname as t from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r' and not c.relrowsecurity`);
check("every table has row level security", noRls.length === 0, JSON.stringify(noRls));
const prices = await sql(`select table_name, column_name from information_schema.columns
  where table_schema = 'public' and column_name ~* 'price|cost'`);
check("no price columns", prices.length === 0, JSON.stringify(prices));
const loose =
  await sql(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prosecdef
    and not coalesce(p.proconfig::text, '') like '%search_path=%'`);
check("security definer functions pin search_path", loose.length === 0, JSON.stringify(loose));
const anonWrites =
  await sql(`select table_name, privilege_type from information_schema.role_table_grants
  where grantee = 'anon' and table_schema = 'public' and privilege_type <> 'SELECT'`);
check(
  "visitors have no table-wide write rights",
  anonWrites.length === 0,
  JSON.stringify(anonWrites),
);

// ── users ────────────────────────────────────────────────────────────
for (const [name, id] of Object.entries(USERS)) {
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${name}@example.com`]);
}
await db.query("update public.user_roles set role = 'admin' where user_id = $1", [USERS.admin]);
check(
  "sign-up creates a profile and role",
  (await sql("select * from public.profiles")).length === 3,
);

// Fixtures for the checks below. They exist only in this throwaway in-memory database.
await db.exec(`
  insert into public.servers (slug, brand, model, status) values
    ('test-visible', 'dell', 'Test Server R1', 'published'),
    ('test-hidden', 'hpe', 'Test Server H1', 'draft');
  insert into public.faqs (question, answer) values ('Q1', 'A1'), ('Q2', 'A2');
`);

// ── visitor ──────────────────────────────────────────────────────────
check("visitor sees only published servers", (await count(visitor, "servers")) === 1);
for (const table of [
  "profiles",
  "user_roles",
  "orders",
  "order_items",
  "invoices",
  "coupons",
  "carts",
  "wishlist_items",
  "licenses",
  "support_tickets",
  "ticket_replies",
  "notifications",
  "admin_activity_log",
  "mfa_recovery_codes",
  "order_internal_notes",
  "stock_movements",
  "contact_requests",
  "auth_throttle",
]) {
  check(`visitor cannot read ${table}`, (await count(visitor, table)) === "denied");
}
const enquiry = (email) => `insert into public.contact_requests
  (name, company, email, phone, priority, message)
  values ('Test Person', 'Test Co', '${email}', '03001234567', 'SLA Support', 'Please call me back soon.')`;
await allowed("visitor can send a contact request", visitor, enquiry("a@example.com"));
await refused(
  "visitor cannot set a request's status",
  visitor,
  `insert into public.contact_requests
  (name, company, email, phone, priority, message, status)
  values ('Test Person', 'Test Co', 'b@example.com', '03001234567', 'x', 'Please call me back soon.', 'closed')`,
);
await refused(
  "visitor cannot add a server",
  visitor,
  "insert into public.servers (slug, brand, model) values ('x', 'dell', 'x')",
);
await refused("visitor cannot edit a server", visitor, "update public.servers set model = 'x'");
for (let i = 0; i < 4; i += 1) await run(visitor, enquiry("a@example.com"));
await refused(
  "sixth request from one email in an hour is refused",
  visitor,
  enquiry("A@example.com"),
);

// ── customers ────────────────────────────────────────────────────────
const alice = as("alice");
const bob = as("bob");
check("customer sees only their own profile", (await count(alice, "profiles")) === 1);
await allowed("customer updates own name", alice, "update public.profiles set full_name = 'Alice'");
await refused(
  "customer cannot make themselves admin",
  alice,
  `update public.user_roles set role = 'admin' where user_id = '${USERS.alice}'`,
);

await allowed(
  "customer places an order",
  alice,
  `insert into public.orders
  (contact_name, contact_email, contact_phone, status, agreed_amount, order_number)
  values ('Alice', 'alice@example.com', '03001234567', 'paid', 1, 'FAKE-1')`,
);
const order = (await sql("select * from public.orders"))[0];
check(
  "new order starts pending, unpriced, with a real number",
  order.status === "pending_approval" &&
    order.agreed_amount === null &&
    order.order_number.startsWith("AIPE-"),
  JSON.stringify([order.status, order.agreed_amount, order.order_number]),
);
await refused(
  "customer cannot order in another name",
  alice,
  `insert into public.orders
  (user_id, contact_name, contact_email, contact_phone)
  values ('${USERS.bob}', 'Bob', 'bob@example.com', '03001234567')`,
);
const serverId = (await sql("select id from public.servers where slug = 'test-visible'"))[0].id;
await allowed(
  "customer adds a catalog item",
  alice,
  `insert into public.order_items
  (order_id, item_type, server_id, name) values ('${order.id}', 'server', '${serverId}', 'Free stuff')`,
);
check(
  "item name comes from the catalog",
  (await sql("select name from public.order_items"))[0]?.name === "Test Server R1",
);
await refused(
  "customer cannot set the amount",
  alice,
  "update public.orders set agreed_amount = 1",
);
await refused(
  "customer cannot approve their order",
  alice,
  "update public.orders set status = 'approved'",
);
check("other customer cannot see the order", (await count(bob, "orders")) === 0);
check("other customer cannot see its items", (await count(bob, "order_items")) === 0);
check("other customer cannot see its history", (await count(bob, "order_status_history")) === 0);
await refused(
  "other customer cannot cancel it",
  bob,
  "update public.orders set status = 'cancelled'",
);
await refused(
  "customer cannot write history",
  alice,
  `insert into public.order_status_history
  (order_id, to_status) values ('${order.id}', 'paid')`,
);

await allowed(
  "customer opens a ticket",
  alice,
  `insert into public.support_tickets
  (subject, description, status) values ('Server down', 'The server stopped responding.', 'resolved')`,
);
const ticket = (await sql("select * from public.support_tickets"))[0];
check("new ticket is open", ticket.status === "open");
await db.query(
  "insert into public.ticket_replies (ticket_id, author_id, body, is_internal) values ($1, $2, 'staff only', true)",
  [ticket.id, USERS.admin],
);
check(
  "internal replies are hidden from the customer",
  (await count(alice, "ticket_replies")) === 0,
);
await refused(
  "customer cannot write an internal reply",
  alice,
  `insert into public.ticket_replies
  (ticket_id, body, is_internal) values ('${ticket.id}', 'x', true)`,
);
await refused(
  "other customer cannot reply",
  bob,
  `insert into public.ticket_replies
  (ticket_id, body) values ('${ticket.id}', 'x')`,
);
await refused(
  "customer cannot resolve a ticket",
  alice,
  "update public.support_tickets set status = 'resolved'",
);

await db.query(
  "insert into public.invoices (order_id, user_id, amount, status) values ($1, $2, 500, 'draft')",
  [order.id, USERS.alice],
);
check("draft invoices are hidden", (await count(alice, "invoices")) === 0);
await refused(
  "customer cannot change an invoice",
  alice,
  "update public.invoices set status = 'paid'",
);
check("customer sees no coupons", (await count(alice, "coupons")) === 0);
check("customer sees no contact requests", (await count(alice, "contact_requests")) === 0);
await refused(
  "customer cannot add a server",
  alice,
  "insert into public.servers (slug, brand, model) values ('x', 'dell', 'x')",
);

await db.query(
  "insert into public.notifications (user_id, type, title) values ($1, 'order', 'Received')",
  [USERS.alice],
);
await allowed(
  "customer marks a notification read",
  alice,
  "update public.notifications set read_at = now()",
);
await refused(
  "customer cannot rewrite a notification",
  alice,
  "update public.notifications set title = 'x'",
);
check("other customer cannot see the notification", (await count(bob, "notifications")) === 0);

// ── admin without the authenticator code ─────────────────────────────
const half = as("admin");
check("admin without 2FA cannot see customers' orders", (await count(half, "orders")) === 0);
check(
  "admin without 2FA cannot read contact requests",
  (await count(half, "contact_requests")) === 0,
);
await refused(
  "admin without 2FA cannot add a server",
  half,
  "insert into public.servers (slug, brand, model) values ('x', 'dell', 'x')",
);

// ── admin with 2FA ───────────────────────────────────────────────────
const admin = as("admin", "aal2");
check("admin sees every order", (await count(admin, "orders")) === 1);
check("admin sees draft servers", (await count(admin, "servers")) === 2);
check("admin reads contact requests", (await count(admin, "contact_requests")) >= 1);
await allowed("admin sets the amount", admin, "update public.orders set agreed_amount = 250000");
await refused(
  "admin cannot skip the order flow",
  admin,
  "update public.orders set status = 'completed'",
);
for (const status of [
  "contacted",
  "approved",
  "payment_pending",
  "paid",
  "processing",
  "completed",
]) {
  await allowed(`order moves to ${status}`, admin, `update public.orders set status = '${status}'`);
}
check("status history is complete", (await count(alice, "order_status_history")) === 7);
await allowed(
  "admin adds stock",
  admin,
  `insert into public.stock_movements (server_id, delta, reason) values ('${serverId}', 3, 'purchase')`,
);
check(
  "stock movement updates the item",
  (await sql(`select stock from public.servers where id = '${serverId}'`))[0].stock === 3,
);
await refused(
  "stock cannot go below zero",
  admin,
  `insert into public.stock_movements (server_id, delta, reason) values ('${serverId}', -4, 'sale')`,
);
check("admin actions are logged", (await count(admin, "admin_activity_log")) > 5);
await refused("admin cannot erase the log", admin, "delete from public.admin_activity_log");

// ── storage ──────────────────────────────────────────────────────────
const upload = "insert into storage.objects (bucket_id, name) values ('server-images', 'a.webp')";
await refused("visitor cannot upload", visitor, upload);
await refused("customer cannot upload", alice, upload);
await allowed("admin uploads", admin, upload);
check(
  "visitor cannot list files",
  (await run(visitor, "select * from storage.objects")).rows.length === 0,
);

// ── two customers cannot see each other ──────────────────────────────
await allowed(
  "customer saves an address",
  alice,
  `insert into public.addresses (full_name, phone, line1, city)
  values ('Alice', '03001234567', 'Street 1', 'Karachi')`,
);
for (const table of ["profiles", "addresses", "orders", "support_tickets", "invoices"]) {
  const column = table === "profiles" ? "id" : "user_id";
  check(
    `other customer cannot read ${table}`,
    (await count(bob, table, `${column} = '${USERS.alice}'`)) === 0,
  );
}
await refused(
  "other customer cannot edit a profile",
  bob,
  `update public.profiles set full_name = 'x' where id = '${USERS.alice}'`,
);
await refused(
  "customer cannot create their own role row",
  bob,
  `insert into public.user_roles (user_id, role) values ('${USERS.bob}', 'admin')`,
);

// ── admin tables: closed to customers and to an admin without 2FA ────
for (const [who, actor] of [
  ["customer", alice],
  ["admin without 2FA", half],
]) {
  for (const table of ["admin_activity_log", "coupons", "order_internal_notes"]) {
    check(`${who} reads nothing from ${table}`, (await count(actor, table)) === 0);
  }
  for (const table of ["mfa_recovery_codes", "auth_throttle"]) {
    check(`${who} is denied ${table}`, (await count(actor, table)) === "denied");
  }
}
check("admin without 2FA sees only their own profile", (await count(half, "profiles")) === 1);
check("admin with 2FA sees every profile", (await count(admin, "profiles")) === 3);
for (const [who, actor] of [
  ["customer", alice],
  ["admin with 2FA", admin],
]) {
  await refused(
    `${who} cannot write the recovery codes`,
    actor,
    `insert into public.mfa_recovery_codes (user_id, code_hash) values ('${USERS.admin}', 'x')`,
  );
}

// ── throttle counters ────────────────────────────────────────────────
const server = { role: "service_role", claims: { role: "service_role" } };
const consume = (bucket) => `select public.consume_rate_limit('${bucket}', 3, 60) as ok`;
for (const [who, actor] of [
  ["visitor", visitor],
  ["customer", alice],
  ["admin with 2FA", admin],
]) {
  // A SELECT affects no rows, so only an error proves it was refused.
  const result = await run(actor, consume("test:bucket-a"));
  check(`${who} cannot use the throttle function`, /permission denied/.test(result.error ?? ""));
}
const attempts = [];
for (let i = 0; i < 4; i += 1) {
  attempts.push((await run(server, consume("test:bucket-b"))).rows[0]?.ok);
}
check(
  "server is allowed three tries, not a fourth",
  `${attempts}` === "true,true,true,false",
  `${attempts}`,
);
check(
  "buckets are counted separately",
  (await run(server, consume("test:bucket-c"))).rows[0]?.ok === true,
);
await db.exec(
  "update public.auth_throttle set window_start = now() - interval '61 seconds' where bucket = 'test:bucket-b'",
);
check(
  "the limit resets after its window",
  (await run(server, consume("test:bucket-b"))).rows[0]?.ok === true,
);

// ── recovery codes and the server key ────────────────────────────────
await allowed(
  "server stores a recovery code hash",
  server,
  `insert into public.mfa_recovery_codes (user_id, code_hash) values ('${USERS.admin}', 'hash')`,
);
const spend = `update public.mfa_recovery_codes set used_at = now()
  where user_id = '${USERS.admin}' and used_at is null returning id`;
check("a recovery code can be spent", (await run(server, spend)).rows.length === 1);
check("but only once", (await run(server, spend)).rows.length === 0);
await allowed("server reads roles", server, "select role from public.user_roles");
await allowed(
  "server writes the security log",
  server,
  `insert into public.admin_activity_log (action, entity) values ('admin.login.failure', 'auth')`,
);
await refused("server cannot erase the log", server, "delete from public.admin_activity_log");

// ── role and admin profile changes are logged ────────────────────────
const logged = async (action) =>
  (
    await sql(`select count(*)::int as n from public.admin_activity_log where action = '${action}'`)
  )[0].n;
const before = await logged("role.changed");
await allowed(
  "server makes a customer an admin",
  server,
  `update public.user_roles set role = 'admin' where user_id = '${USERS.bob}'`,
);
await allowed(
  "server removes it again",
  server,
  `update public.user_roles set role = 'customer' where user_id = '${USERS.bob}'`,
);
check("both role changes are logged", (await logged("role.changed")) === before + 2);
const profileLogs = await logged("admin.profile.updated");
await run(admin, `update public.profiles set full_name = 'Boss' where id = '${USERS.admin}'`);
check(
  "admin profile change is logged",
  (await logged("admin.profile.updated")) === profileLogs + 1,
);
await run(alice, "update public.profiles set full_name = 'Alice B'");
check(
  "customer profile change is not logged",
  (await logged("admin.profile.updated")) === profileLogs + 1,
);

// ── re-running keeps data and admin edits ────────────────────────────
await db.exec(`update public.servers set model = 'Edited by admin' where slug = 'test-visible';
  delete from public.faqs where id = (select id from public.faqs limit 1);`);
try {
  await db.exec(master);
  check("master.sql runs again on a used database", true);
} catch (error) {
  check("master.sql runs again on a used database", false, error.message);
}
check(
  "admin edits survive a re-run",
  (await sql("select model from public.servers where slug = 'test-visible'"))[0].model ===
    "Edited by admin",
);
check(
  "deleted content stays deleted",
  (await sql("select count(*)::int as n from public.faqs"))[0].n === 1,
);
check("orders survive a re-run", (await sql("select * from public.orders")).length === 1);

// ═════════════════════════════════════════════════════════════════════
// 0011: admin dashboard
// ═════════════════════════════════════════════════════════════════════
const one = async (query) => (await sql(query))[0];
const scalar = async (query) => Object.values(await one(query))[0];

// ── the screens and the database agree on the order flow ─────────────
const disagreements = [];
for (const from of ORDER_STATUSES) {
  for (const to of ORDER_STATUSES) {
    if (from === to) continue;
    await db.exec("begin");
    let accepted = true;
    try {
      const { id } = await one(`insert into public.orders
        (user_id, status, contact_name, contact_email, contact_phone)
        values ('${USERS.bob}', '${from}', 'Bob', 'bob@example.com', '03001234567') returning id`);
      await db.query(`update public.orders set status = '${to}' where id = '${id}'`);
    } catch {
      accepted = false;
    }
    await db.exec("rollback");
    if (accepted !== NEXT_ORDER_STATUSES[from].includes(to)) disagreements.push(`${from}>${to}`);
  }
}
check(
  "order flow matches the trigger for all 56 changes",
  disagreements.length === 0,
  `${disagreements}`,
);

// ── every admin table, for every kind of caller ──────────────────────
// Each entry: a statement only an administrator may run.
const bobId = USERS.bob;
const orderId = order.id;
const adminWrites = {
  categories: "insert into public.categories (kind, slug, name) values ('product', 'w-cat', 'W')",
  products: "insert into public.products (slug, name) values ('w-prod', 'W')",
  product_images: `insert into public.product_images (product_id, path)
    select id, 'w.webp' from public.products limit 1`,
  services: "insert into public.services (slug, title) values ('w-serv', 'W')",
  servers: "insert into public.servers (slug, brand, model) values ('w-srv', 'dell', 'W')",
  server_images: `insert into public.server_images (server_id, path)
    values ('${serverId}', 'w.webp')`,
  stock_movements: `insert into public.stock_movements (server_id, delta, reason)
    values ('${serverId}', 1, 'purchase')`,
  pages: "insert into public.pages (slug, title) values ('/w', 'W')",
  page_sections: `insert into public.page_sections (page_id, key)
    select id, 'w' from public.pages limit 1`,
  blog_posts: "insert into public.blog_posts (slug, title) values ('w-post', 'W')",
  partners: "insert into public.partners (name) values ('W')",
  clients: "insert into public.clients (name, category) values ('W', 'public')",
  faqs: "insert into public.faqs (question, answer) values ('W?', 'W')",
  site_settings: `insert into public.site_settings (key, value) values ('w', '"w"')`,
  coupons: `insert into public.coupons (code, discount_type, discount_value)
    values ('WELCOME', 'fixed', 1)`,
  invoices: `insert into public.invoices (order_id, user_id, amount)
    values ('${orderId}', '${USERS.alice}', 1)`,
  licenses: `insert into public.licenses (user_id, product_name) values ('${bobId}', 'W')`,
  order_internal_notes: `insert into public.order_internal_notes (order_id, body)
    values ('${orderId}', 'W')`,
  order_payment_records: `insert into public.order_payment_records (order_id, method, reference)
    values ('${orderId}', 'jazzcash', 'W-1')`,
  notifications: `insert into public.notifications (user_id, type, title)
    values ('${bobId}', 'w', 'W')`,
};
await db.exec(`insert into public.products (slug, name) values ('fixture', 'Fixture');
  insert into public.pages (slug, title) values ('/', 'Home')`);
const carol = "00000000-0000-4000-8000-00000000000c";
await db.query("insert into auth.users (id, email) values ($1, 'carol@example.com')", [carol]);
USERS.carol = carol;
for (const [table, statement] of Object.entries(adminWrites)) {
  await refused(`visitor cannot write ${table}`, visitor, statement);
  await refused(`customer cannot write ${table}`, as("carol"), statement);
  await refused(`admin without 2FA cannot write ${table}`, half, statement);
  await allowed(`admin with 2FA can write ${table}`, admin, statement);
}
// Updating and deleting: nothing may change for anyone but the 2FA admin.
for (const table of Object.keys(adminWrites)) {
  if (
    ["stock_movements", "order_internal_notes", "order_payment_records", "site_settings"].includes(
      table,
    )
  )
    continue;
  const touch =
    table === "product_images" || table === "server_images"
      ? "alt = 'x'"
      : table === "notifications"
        ? "read_at = now()"
        : table === "invoices"
          ? "currency = 'USD'"
          : table === "licenses"
            ? "vendor = 'x'"
            : table === "coupons"
              ? "active = false"
              : "created_at = now()";
  for (const [who, actor] of [
    ["customer", as("carol")],
    ["admin without 2FA", half],
  ]) {
    await refused(`${who} cannot update ${table}`, actor, `update public.${table} set ${touch}`);
    await refused(`${who} cannot delete from ${table}`, actor, `delete from public.${table}`);
  }
}
await refused(
  "admin cannot edit a payment record",
  admin,
  "update public.order_payment_records set verified = true",
);
await refused(
  "admin cannot delete a payment record",
  admin,
  "delete from public.order_payment_records",
);
await refused(
  "a payment record needs a reference or a note",
  admin,
  `insert into public.order_payment_records (order_id, method) values ('${orderId}', 'jazzcash')`,
);
await refused(
  "customer cannot read payment records",
  alice,
  "select * from public.order_payment_records",
);

// ── the admin functions ──────────────────────────────────────────────
const fixtureId = await scalar("select id from public.products where slug = 'fixture'");
const adminCalls = [
  "select * from public.admin_list_customers()",
  `select * from public.admin_contacts(array['${USERS.alice}']::uuid[])`,
  "select public.admin_dashboard_stats()",
  `select public.admin_set_stock('product', '${fixtureId}', 9)`,
  `select public.admin_reorder_images('server', '${serverId}', array[]::uuid[])`,
  `select public.admin_set_customer_blocked('${USERS.bob}', true)`,
];
for (const statement of adminCalls) {
  const name = statement.match(/public\.(\w+)/)[1];
  for (const [who, actor] of [
    ["visitor", visitor],
    ["customer", as("carol")],
    ["admin without 2FA", half],
  ]) {
    const result = await run(actor, statement);
    check(
      `${who} cannot call ${name}`,
      /not allowed|permission denied/.test(result.error ?? ""),
      result.error ?? "accepted",
    );
  }
}
const listed = await run(admin, "select * from public.admin_list_customers()");
check(
  "customer list leaves administrators out",
  listed.rows.length === 3 && !listed.rows.some((row) => row.email === "admin@example.com"),
  listed.error ?? `${listed.rows.length}`,
);
check(
  "customer search finds by email",
  (await run(admin, "select * from public.admin_list_customers('ALICE@')")).rows.length === 1,
);
check(
  "customer search treats % as text",
  (await run(admin, "select * from public.admin_list_customers('%')")).rows.length === 0,
);
const stats = (await run(admin, "select public.admin_dashboard_stats() as s")).rows[0]?.s;
check(
  "dashboard figures come back",
  stats?.orders_total === 1 && Number(stats.agreed_total) === 250000,
  JSON.stringify(stats),
);

// ── stock through the ledger ─────────────────────────────────────────
const stockOf = () => scalar(`select stock from public.products where id = '${fixtureId}'`);
const movements = () =>
  scalar(`select count(*)::int from public.stock_movements where product_id = '${fixtureId}'`);
const setStock = (value) =>
  allowed(
    `set stock to ${value}`,
    admin,
    `select public.admin_set_stock('product', '${fixtureId}', ${value}, 'count')`,
  );
await setStock("null");
await setStock(0);
check(
  "first count of zero is stored without a movement",
  (await stockOf()) === 0 && (await movements()) === 0,
);
await setStock(7);
check("setting a count adds one movement", (await stockOf()) === 7 && (await movements()) === 1);
await setStock(7);
check("the same count adds nothing", (await movements()) === 1);
await setStock(2);
check(
  "lowering adds a negative movement",
  (await stockOf()) === 2 &&
    (await scalar(
      `select sum(delta)::int from public.stock_movements where product_id = '${fixtureId}'`,
    )) === 2,
);
await setStock("null");
check("clearing means not counted", (await stockOf()) === null);
await refused(
  "stock cannot be set below zero",
  admin,
  `select public.admin_set_stock('product', '${fixtureId}', -1)`,
);

// ── categories ───────────────────────────────────────────────────────
await db.exec(`insert into public.categories (kind, slug, name) values
  ('server', 'rack', 'Rack'), ('server', 'tower', 'Tower'), ('blog', 'news', 'News')`);
const cat = (slug) => `(select id from public.categories where slug = '${slug}')`;
await allowed(
  "admin files a server under a server category",
  admin,
  `update public.servers set category_id = ${cat("rack")} where id = '${serverId}'`,
);
await refused(
  "a server cannot take a blog category",
  admin,
  `update public.servers set category_id = ${cat("news")} where id = '${serverId}'`,
);
await refused(
  "a category with items cannot be deleted",
  admin,
  "delete from public.categories where slug = 'rack'",
);
await refused(
  "nor change its type",
  admin,
  "update public.categories set kind = 'blog' where slug = 'rack'",
);
await refused(
  "a parent must be the same type",
  admin,
  `update public.categories set parent_id = ${cat("news")} where slug = 'tower'`,
);
await allowed(
  "a child category",
  admin,
  `update public.categories set parent_id = ${cat("rack")} where slug = 'tower'`,
);
await refused(
  "categories cannot form a loop",
  admin,
  `update public.categories set parent_id = ${cat("tower")} where slug = 'rack'`,
);
await refused(
  "a category cannot be its own parent",
  admin,
  "update public.categories set parent_id = id where slug = 'tower'",
);
await allowed(
  "an empty category can be deleted",
  admin,
  "delete from public.categories where slug = 'news'",
);

// ── photo order ──────────────────────────────────────────────────────
await db.exec(`delete from public.server_images;
  insert into public.server_images (server_id, path, sort_order) values
  ('${serverId}', 'a', 0), ('${serverId}', 'b', 1)`);
const ids = async () =>
  (await sql(`select id from public.server_images order by sort_order`)).map((row) => row.id);
const [first, second] = await ids();
await allowed(
  "admin reorders photos",
  admin,
  `select public.admin_reorder_images('server', '${serverId}', array['${second}','${first}']::uuid[])`,
);
check("the new order is saved", `${await ids()}` === `${[second, first]}`);
await refused(
  "an incomplete order is refused",
  admin,
  `select public.admin_reorder_images('server', '${serverId}', array['${first}']::uuid[])`,
);
await refused(
  "a repeated photo is refused",
  admin,
  `select public.admin_reorder_images('server', '${serverId}', array['${first}','${first}']::uuid[])`,
);

// ── blocked customer ─────────────────────────────────────────────────
await db.exec(`insert into public.carts (user_id) values ('${USERS.alice}');
  insert into public.licenses (user_id, product_name) values ('${USERS.alice}', 'Fixture')`);
const owned = [
  "profiles",
  "user_roles",
  "addresses",
  "carts",
  "orders",
  "order_items",
  "order_status_history",
  "licenses",
  "support_tickets",
  "notifications",
];
for (const table of owned) {
  check(`before blocking, the customer reads ${table}`, (await count(alice, table)) > 0);
}
await refused(
  "customer cannot block themselves or others",
  alice,
  "update public.profiles set blocked = true",
);
await refused(
  "admin cannot be blocked",
  admin,
  `update public.profiles set blocked = true where id = '${USERS.admin}'`,
);
await refused(
  "admin cannot block their own account",
  admin,
  `select public.admin_set_customer_blocked('${USERS.admin}', true)`,
);
await allowed(
  "admin blocks a customer",
  admin,
  `select public.admin_set_customer_blocked('${USERS.alice}', true, 'chargeback')`,
);
check("the block is logged", (await logged("customer.blocked")) === 1);
check(
  "the website can tell they are blocked",
  (await run(alice, "select public.my_account_blocked() as b")).rows[0]?.b === true,
);
check(
  "another customer is not affected",
  (await run(bob, "select public.my_account_blocked() as b")).rows[0]?.b === false,
);
for (const table of owned) {
  check(`a blocked customer reads nothing from ${table}`, (await count(alice, table)) === 0);
}
for (const [name, statement] of Object.entries({
  "update their profile": "update public.profiles set full_name = 'x'",
  "unblock themselves": "update public.profiles set blocked = false",
  "add an address": `insert into public.addresses (full_name, phone, line1, city) values ('A B', '03001234567', 'Street', 'Karachi')`,
  "place an order": `insert into public.orders (contact_name, contact_email, contact_phone) values ('Alice', 'a@example.com', '03001234567')`,
  "open a ticket": `insert into public.support_tickets (subject, description) values ('Again', 'Something is broken again.')`,
  "add to cart": `insert into public.cart_items (cart_id, server_id) select id, '${serverId}' from public.carts`,
  "save a wishlist item": `insert into public.wishlist_items (server_id) values ('${serverId}')`,
  "send a signed-in enquiry": enquiry("blocked@example.com"),
})) {
  await refused(`a blocked customer cannot ${name}`, alice, statement);
}
await refused(
  "a blocked account cannot be made an admin",
  server,
  `update public.user_roles set role = 'admin' where user_id = '${USERS.alice}'`,
);
await allowed(
  "admin still sees the blocked customer's orders",
  admin,
  "select * from public.orders",
);
check(
  "admin still counts them",
  (await count(admin, "orders", `user_id = '${USERS.alice}'`)) === 1,
);
await allowed(
  "admin unblocks",
  admin,
  `select public.admin_set_customer_blocked('${USERS.alice}', false)`,
);
check("unblocked, they read their orders again", (await count(alice, "orders")) === 1);
await db.exec(master);
check("master.sql runs a third time with dashboard data present", true);

// ── Importing the built-in servers ───────────────────────────────────
{
  const rows = allServers.map((server, index) => toRow(fromBuiltIn(server), index));
  const columns = Object.keys(rows[0]);
  const insert = `insert into public.servers (${columns.join(",")})
    select ${columns.join(",")} from jsonb_populate_recordset(null::public.servers, $1::jsonb)
    on conflict (slug) do nothing returning id`;
  // One model exists already, edited by the admin.
  await run(
    admin,
    `insert into public.servers (slug, brand, model, status)
    values ('${rows[0].slug}', '${rows[0].brand}', 'Edited by hand', 'draft')`,
  );
  const first = await run(admin, insert, [JSON.stringify(rows)]);
  check(
    "every missing built-in server is accepted by the database",
    first.rows?.length === rows.length - 1,
    first.error ?? String(first.rows?.length),
  );
  const again = await run(admin, insert, [JSON.stringify(rows)]);
  check("importing again adds nothing", again.rows?.length === 0, again.error);
  const kept = await run(
    admin,
    `select model, status from public.servers where slug = '${rows[0].slug}'`,
  );
  check(
    "an edited server is not overwritten",
    kept.rows?.[0]?.model === "Edited by hand" && kept.rows[0].status === "draft",
  );
  const logged = await run(
    admin,
    "select count(*)::int as n from public.admin_activity_log where entity = 'servers' and action = 'insert'",
  );
  check("the import is in the activity log", logged.rows?.[0]?.n >= rows.length, logged.error);
  await refused("a customer cannot import servers", as("bob"), insert, [JSON.stringify(rows)]);
}

// ── What the public pages can read ───────────────────────────────────
{
  const setup = [
    `insert into public.categories (kind, slug, name) values ('product', 'p5-cat', 'P5')`,
    `insert into public.products (slug, name, status) values
      ('p5-live', 'Live', 'published'), ('p5-draft', 'Draft', 'draft'), ('p5-old', 'Old', 'archived')`,
    `insert into public.product_images (product_id, path)
      select id, slug || '/a.webp' from public.products where slug like 'p5-%'`,
    `insert into public.services (slug, title, duration, status) values
      ('p5-svc', 'Live', '2 days', 'published'), ('p5-svc-draft', 'Draft', null, 'draft'),
      ('p5-svc-old', 'Old', null, 'archived')`,
    `insert into public.blog_posts (slug, title, status, published_at) values
      ('p5-post', 'Live', 'published', now() - interval '1 day'),
      ('p5-future', 'Later', 'published', now() + interval '1 day'),
      ('p5-undated', 'No date', 'published', null),
      ('p5-post-draft', 'Draft', 'draft', now() - interval '1 day')`,
    `insert into public.site_settings (key, value, is_public) values
      ('p5.public', '"a"', true), ('p5.private', '"b"', false)`,
  ];
  for (const statement of setup) await allowed("phase 5 data is entered", admin, statement);

  const visible = async (table, column = "slug", like = "p5-%") =>
    (
      await run(
        visitor,
        `select ${column} as v from public.${table} where ${column} like '${like}'`,
      )
    ).rows
      .map((row) => row.v)
      .sort()
      .join(",");
  check("visitor sees only the published product", (await visible("products")) === "p5-live");
  check(
    "visitor sees only its picture",
    (await visible("product_images", "path")) === "p5-live/a.webp",
  );
  check("visitor sees only the published service", (await visible("services")) === "p5-svc");
  check(
    "visitor sees no draft, future or undated post",
    (await visible("blog_posts")) === "p5-post",
  );
  check(
    "visitor sees only public settings",
    (await visible("site_settings", "key", "p5.%")) === "p5.public",
  );

  for (const table of [
    "orders",
    "order_items",
    "order_internal_notes",
    "invoices",
    "carts",
    "cart_items",
    "wishlist_items",
    "profiles",
    "user_roles",
    "addresses",
    "admin_activity_log",
    "contact_requests",
    "support_tickets",
    "coupons",
    "licenses",
  ]) {
    await refused(`visitor cannot read ${table}`, visitor, `select * from public.${table}`);
  }

  const priced = await db.query(`select table_name || '.' || column_name as c
    from information_schema.columns
    where table_schema = 'public' and column_name ~ '(price|amount|cost)'
      and table_name in ('products', 'services', 'servers', 'blog_posts', 'categories', 'site_settings')`);
  check(
    "no public table has a price column",
    priced.rows.length === 0,
    JSON.stringify(priced.rows),
  );

  const carol = as("bob");
  await allowed(
    "a customer adds a published product to their cart",
    carol,
    `insert into public.carts default values on conflict (user_id) do nothing`,
  );
  await allowed(
    "a customer adds the line",
    carol,
    `insert into public.cart_items (cart_id, product_id, quantity)
      select c.id, p.id, 2 from public.carts c, public.products p where p.slug = 'p5-live'`,
  );
  check(
    "another customer does not see it",
    (await count(as("alice"), "cart_items", "quantity = 2 and product_id is not null")) === 0,
  );
}

console.log(`${passed} checks passed, ${failures.length} failed`);
if (failures.length) {
  console.error(failures.map((f) => `  FAIL ${f}`).join("\n"));
  process.exit(1);
}
