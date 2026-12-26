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
import {
  blockedReason,
  NEXT_ORDER_STATUSES,
  ORDER_STATUSES,
} from "../src/lib/admin/order-status.ts";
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

// A foreign key without an index makes deletes and lookups read the whole table.
const unindexed = await sql(`select c.conrelid::regclass::text || '.' || a.attname as fk
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace and not exists
    (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])`);
check(
  "every foreign key has an index",
  unindexed.length === 0,
  unindexed.map((r) => r.fk).join(", "),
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

const serverId = (await sql("select id from public.servers where slug = 'test-visible'"))[0].id;
const placeOrder = (method = "bank_transfer") =>
  `select public.place_order('Alice', 'Alice@Example.com', '03001234567', '', 'Street 1, Block 2', 'Karachi', '', '${method}') as number`;
await allowed("customer starts a cart", alice, "insert into public.carts default values");
await allowed(
  "customer adds a server to it",
  alice,
  `insert into public.cart_items (cart_id, server_id) select id, '${serverId}' from public.carts`,
);
await allowed("customer places an order", alice, placeOrder());
const order = (await sql("select * from public.orders"))[0];
check(
  "new order starts pending, unpriced, with a real number",
  order.status === "pending_approval" &&
    order.agreed_amount === null &&
    order.order_number.startsWith("AIPE-") &&
    order.contact_email === "alice@example.com",
  JSON.stringify([order.status, order.agreed_amount, order.order_number]),
);
check(
  "item name comes from the catalog",
  (await sql("select name from public.order_items"))[0]?.name === "Test Server R1",
);
await refused(
  "customer cannot insert an order directly",
  alice,
  `insert into public.orders (contact_name, contact_email, contact_phone, status, agreed_amount, order_number)
  values ('Alice', 'alice@example.com', '03001234567', 'paid', 1, 'FAKE-1')`,
);
await refused(
  "customer cannot add an item to an order",
  alice,
  `insert into public.order_items (order_id, item_type, server_id, name)
  values ('${order.id}', 'server', '${serverId}', 'Free stuff')`,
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

// An invoice copies the order's amount, so one has to be recorded first.
await db.query("update public.orders set agreed_amount = 500 where id = $1", [order.id]);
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
  if (status === "paid") {
    await refused(
      "paid needs a verified payment first",
      admin,
      "update public.orders set status = 'paid'",
    );
    await allowed(
      "admin records a verified payment",
      admin,
      `insert into public.order_payment_records (order_id, method, reference, verified)
      values ('${order.id}', 'bank_transfer', 'T-1', true)`,
    );
  }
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
        (user_id, status, contact_name, contact_email, contact_phone, agreed_amount, payment_method)
        values ('${USERS.bob}', '${from}', 'Bob', 'bob@example.com', '03001234567', 1, 'cash_on_delivery')
        returning id`);
      await db.query(`insert into public.order_payment_records (order_id, method, reference, verified)
        values ('${id}', 'cash_on_delivery', 'R-1', true)`);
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
// Only one invoice per order may be open; the earlier draft is set aside for the insert below.
await db.exec("update public.invoices set status = 'void'");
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
    // Anyone may mark their own notification read, so only other people's are tried.
    const others = table === "notifications" ? ` where user_id <> '${USERS.admin}'` : "";
    await refused(
      `${who} cannot update ${table}`,
      actor,
      `update public.${table} set ${touch}${others}`,
    );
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
// Alice already has a cart from the order she placed above.
await db.exec(`insert into public.carts (user_id) values ('${USERS.alice}') on conflict do nothing;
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
  "place an order": placeOrder(),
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

// ═════════════════════════════════════════════════════════════════════
// 0013: orders, stock, payment rules and notifications
// ═════════════════════════════════════════════════════════════════════
{
  const buyer = as("carol");
  await db.query(`insert into public.products (slug, name, stock, status)
    values ('p6-switch', 'Phase Six Switch', 3, 'published'), ('p6-draft', 'Not on sale', 5, 'draft')`);
  const item = await scalar("select id from public.products where slug = 'p6-switch'");
  const hidden = await scalar("select id from public.products where slug = 'p6-draft'");
  const place = (method = "bank_transfer", address = "House 5, Street 9") =>
    `select public.place_order('Carol', 'carol@example.com', '03001234567', 'Carol Co', '${address}', 'Lahore', 'note', '${method}') as number`;
  const stock = () => scalar(`select stock from public.products where id = '${item}'`);
  const ordersOfCarol = () =>
    scalar(`select count(*)::int from public.orders where user_id = '${USERS.carol}'`);
  const newest = () =>
    one(`select * from public.orders where user_id = '${USERS.carol}'
      order by order_number desc limit 1`);
  const fill = async (quantity, productId = item) => {
    await run(buyer, "delete from public.cart_items");
    await allowed(
      "item goes into the cart",
      buyer,
      `insert into public.cart_items (cart_id, product_id, quantity)
       select id, '${productId}', ${quantity} from public.carts`,
    );
  };
  const fails = async (name, actor, statement, pattern) => {
    const result = await run(actor, statement);
    check(name, pattern.test(result.error ?? ""), result.error ?? "accepted");
  };
  const move = (id, status) => `update public.orders set status = '${status}' where id = '${id}'`;

  await fails("visitor cannot place an order", visitor, place(), /permission denied/);
  await allowed("new buyer gets a cart", buyer, "insert into public.carts default values");
  await fails("an empty cart places nothing", buyer, place(), /cart_empty/);
  await fill(5);
  await fails(
    "more than the stock is refused",
    buyer,
    place(),
    /not_enough_stock: Phase Six Switch/,
  );
  check(
    "a refused order leaves nothing behind",
    (await ordersOfCarol()) === 0 && (await count(buyer, "cart_items")) === 1,
  );
  await fill(1, hidden);
  await fails("an unpublished item is refused", buyer, place(), /item_unavailable/);
  await fill(2);
  await fails("a missing address is refused", buyer, place("jazzcash", "x"), /details_missing/);
  await allowed("the order is placed", buyer, place());
  const first = await newest();
  check(
    "it is complete: pending, unpriced, one item, one history row, empty cart, stock untouched",
    first.status === "pending_approval" &&
      first.agreed_amount === null &&
      first.shipping_address.city === "Lahore" &&
      (await count(buyer, "order_items", `order_id = '${first.id}' and quantity = 2`)) === 1 &&
      (await count(buyer, "order_status_history", `order_id = '${first.id}'`)) === 1 &&
      (await count(buyer, "cart_items")) === 0 &&
      (await stock()) === 3,
  );
  await fails("a second press places nothing", buyer, place(), /cart_empty/);
  check(
    "the team and the buyer are told",
    (await count(admin, "notifications", `order_id = '${first.id}' and type = 'order.new'`)) ===
      1 && (await count(buyer, "notifications", `order_id = '${first.id}'`)) === 1,
  );
  check(
    "the team notice carries no customer details",
    (await count(admin, "notifications", `order_id = '${first.id}' and body ilike '%carol%'`)) ===
      0,
  );
  check(
    "another customer sees nothing of it",
    (await count(bob, "orders", `id = '${first.id}'`)) === 0,
  );
  check(
    "another customer gets no notification",
    (await count(bob, "notifications", `order_id = '${first.id}'`)) === 0,
  );
  await refused(
    "a duplicate order number is impossible",
    admin,
    `insert into public.orders (order_number, contact_name, contact_email, contact_phone)
     values ('${first.order_number}', 'Dup', 'd@example.com', '03001234567')`,
  );

  // Approval takes the stock, once.
  await refused("admin without 2FA cannot approve", half, move(first.id, "approved"));
  await refused("the buyer cannot approve", buyer, move(first.id, "approved"));
  await allowed("admin approves", admin, move(first.id, "approved"));
  check("stock leaves on approval", (await stock()) === 1);
  check(
    "the ledger names the order",
    (await count(
      admin,
      "stock_movements",
      `order_id = '${first.id}' and reason = 'sale' and delta = -2`,
    )) === 1,
  );
  await refused("approval cannot be repeated", admin, move(first.id, "contacted"));
  await refused("the buyer cannot cancel an approved order", buyer, move(first.id, "cancelled"));

  // Payment rules.
  await fails("payment needs an amount", admin, move(first.id, "payment_pending"), /agreed amount/);
  await fails(
    "only COD skips payment",
    admin,
    move(first.id, "processing"),
    /agreed amount|cash on delivery/,
  );
  await allowed(
    "admin records the amount",
    admin,
    `update public.orders set agreed_amount = 90000 where id = '${first.id}'`,
  );
  await fails(
    "bank transfer cannot skip payment",
    admin,
    move(first.id, "processing"),
    /cash on delivery/,
  );
  await allowed("payment is pending", admin, move(first.id, "payment_pending"));
  await fails(
    "the amount cannot be removed now",
    admin,
    `update public.orders set agreed_amount = null where id = '${first.id}'`,
    /agreed amount/,
  );
  await fails("paid needs a verified record", admin, move(first.id, "paid"), /verified payment/);
  await allowed(
    "admin records an unverified claim",
    admin,
    `insert into public.order_payment_records (order_id, method, note) values ('${first.id}', 'bank_transfer', 'claimed')`,
  );
  await fails(
    "an unverified record is not enough",
    admin,
    move(first.id, "paid"),
    /verified payment/,
  );
  check(
    "amount history is kept with the author",
    (await count(
      admin,
      "order_amount_history",
      `order_id = '${first.id}' and new_amount = 90000 and changed_by = '${USERS.admin}'`,
    )) === 1,
  );
  check("the buyer cannot read it", (await count(buyer, "order_amount_history")) === 0);
  check("nor can admin without 2FA", (await count(half, "order_amount_history")) === 0);
  await refused(
    "nobody can write the history by hand",
    admin,
    `insert into public.order_amount_history (order_id, new_amount) values ('${first.id}', 1)`,
  );
  check("the buyer reads no internal notes", (await count(buyer, "order_internal_notes")) === 0);

  // Cancelling after approval returns the stock, once.
  await allowed("admin cancels the approved order", admin, move(first.id, "cancelled"));
  check("stock comes back", (await stock()) === 3);
  check(
    "exactly one release",
    (await count(
      admin,
      "stock_movements",
      `order_id = '${first.id}' and reason = 'release' and delta = 2`,
    )) === 1,
  );
  await refused("a cancelled order stays cancelled", admin, move(first.id, "approved"));
  await fails(
    "its amount is fixed",
    admin,
    `update public.orders set agreed_amount = 1 where id = '${first.id}'`,
    /fixed/,
  );
  check("stock is still right", (await stock()) === 3);

  // Two requests for the last units: only one can be approved.
  await fill(2);
  await allowed("second order", buyer, place("cash_on_delivery"));
  const second = await newest();
  await fill(2);
  await allowed("third order for the same units", buyer, place("cash_on_delivery"));
  const third = await newest();
  await allowed("the first of the two is approved", admin, move(second.id, "approved"));
  await fails(
    "the other cannot be",
    admin,
    move(third.id, "approved"),
    /not enough stock for Phase Six Switch/,
  );
  check(
    "and it stays pending with no movement",
    (await one(`select status from public.orders where id = '${third.id}'`)).status ===
      "pending_approval" &&
      (await stock()) === 1 &&
      (await count(admin, "stock_movements", `order_id = '${third.id}'`)) === 0,
  );
  await allowed("the buyer cancels their pending order", buyer, move(third.id, "cancelled"));
  check(
    "which releases nothing",
    (await stock()) === 1 &&
      (await count(admin, "stock_movements", `order_id = '${third.id}'`)) === 0,
  );
  check(
    "the team hears of the cancellation",
    (await count(
      admin,
      "notifications",
      `order_id = '${third.id}' and type = 'order.cancelled'`,
    )) === 1,
  );

  // Cash on delivery: straight to processing, then paid on delivery.
  await allowed(
    "COD amount",
    admin,
    `update public.orders set agreed_amount = 100 where id = '${second.id}'`,
  );
  await allowed("COD goes to processing", admin, move(second.id, "processing"));
  await fails(
    "completing needs the payment",
    admin,
    move(second.id, "completed"),
    /verified payment/,
  );
  await allowed(
    "payment received on delivery",
    admin,
    `insert into public.order_payment_records (order_id, method, note, verified) values ('${second.id}', 'cash_on_delivery', 'received', true)`,
  );
  await allowed("COD completes", admin, move(second.id, "completed"));
  check("completing takes no more stock", (await stock()) === 1);

  // Five successful orders an hour.
  for (const attempt of [4, 5]) {
    await fill(1);
    await allowed(`order ${attempt}`, buyer, place());
  }
  await fill(1);
  await fails("the sixth within an hour is refused", buyer, place(), /too_many_orders/);
  check("and nothing was created", (await ordersOfCarol()) === 5);
}

// ── the screens and the database agree on each step's conditions ─────
{
  const differences = [];
  let tried = 0;
  for (const from of ORDER_STATUSES) {
    for (const to of NEXT_ORDER_STATUSES[from]) {
      for (const agreedAmount of [null, 1]) {
        for (const paymentMethod of ["cash_on_delivery", "bank_transfer"]) {
          for (const paymentVerified of [false, true]) {
            tried += 1;
            await db.exec("begin");
            let accepted = true;
            try {
              const { id } = await one(`insert into public.orders
                (user_id, status, contact_name, contact_email, contact_phone, agreed_amount, payment_method)
                values ('${USERS.bob}', '${from}', 'Bob', 'bob@example.com', '03001234567',
                  ${agreedAmount ?? "null"}, '${paymentMethod}') returning id`);
              if (paymentVerified) {
                await db.query(`insert into public.order_payment_records (order_id, method, note, verified)
                  values ('${id}', '${paymentMethod}', 'x', true)`);
              }
              await db.query(`update public.orders set status = '${to}' where id = '${id}'`);
            } catch {
              accepted = false;
            }
            await db.exec("rollback");
            const facts = { status: from, agreedAmount, paymentMethod, paymentVerified };
            if (accepted !== (blockedReason(facts, to) === null)) {
              differences.push(JSON.stringify([facts, to, accepted]));
            }
          }
        }
      }
    }
  }
  check(
    `conditions match the database in all ${tried} cases`,
    differences.length === 0,
    differences.slice(0, 3).join(" "),
  );
}

// ═════════════════════════════════════════════════════════════════════
// 0014: licenses, invoices, support tickets, reminders
// ═════════════════════════════════════════════════════════════════════
{
  const rejects = async (name, actor, statement, message) => {
    const result = await run(actor, statement);
    check(name, message.test(result.error ?? ""), result.error ?? "statement was accepted");
  };
  const newUser = async (name, n) => {
    const id = `00000000-0000-4000-8000-0000000000${n}`;
    await db.query("insert into auth.users (id, email) values ($1, $2)", [
      id,
      `${name}@example.com`,
    ]);
    USERS[name] = id;
    return as(name);
  };
  const dave = await newUser("dave", "d1");
  const erin = await newUser("erin", "e1");
  const half = as("admin");
  const newOrder = async (user, amount) =>
    (
      await one(`insert into public.orders
        (user_id, status, contact_name, contact_email, contact_phone, agreed_amount, payment_method)
        values ('${USERS[user]}', 'approved', 'Test', 't@example.com', '03001234567', ${amount}, 'bank_transfer')
        returning id, order_number`)
    ).id;
  const order1 = await newOrder("dave", 1000);
  const order2 = await newOrder("dave", "null");
  const order3 = await newOrder("dave", 200);
  const order4 = await newOrder("dave", 300);
  const erinOrder = await newOrder("erin", 50);
  const day = (offset) => `((now() at time zone 'Asia/Karachi')::date + ${offset})`;
  const notices = (user, type) =>
    scalar(`select count(*)::int from public.notifications
      where user_id = '${USERS[user]}' and type = '${type}'`);

  // ── licenses ───────────────────────────────────────────────────────
  const license = (user, orderRef, expires, extra = "null") =>
    `insert into public.licenses (user_id, order_id, product_name, expires_on, starts_on)
     values ('${USERS[user]}', ${orderRef ? `'${orderRef}'` : "null"}, 'Test SLA', ${expires}, ${extra})`;
  await allowed("admin adds a license to an order", admin, license("dave", order1, day(3)));
  await rejects(
    "a license cannot use another customer's order",
    admin,
    license("dave", erinOrder, day(30)),
    /another customer/,
  );
  await rejects(
    "a license sold with an order needs an expiry date",
    admin,
    license("dave", order1, "null"),
    /needs an expiry date/,
  );
  await rejects(
    "a license cannot end before it starts",
    admin,
    license("dave", null, day(1), day(10)),
    /licenses_dates_check/,
  );
  check(
    "the customer is told about the new license",
    (await notices("dave", "license.created")) === 1,
  );
  check("the customer sees their license", (await count(dave, "licenses")) === 1);
  check("another customer does not", (await count(erin, "licenses")) === 0);
  await refused(
    "a customer cannot edit their license",
    dave,
    "update public.licenses set seats = 99",
  );
  await refused("a customer cannot delete their license", dave, "delete from public.licenses");
  await refused("a customer cannot add a license", dave, license("dave", null, day(30)));
  const soon = (await one("select id from public.licenses where product_name = 'Test SLA'")).id;

  // ── expiry reminders ───────────────────────────────────────────────
  const remind = (id) => `select public.admin_send_expiry_reminders(${id ? `'${id}'` : ""}) as n`;
  await refused("a visitor cannot send reminders", visitor, remind());
  await refused("a customer cannot send reminders", dave, remind());
  await refused("admin without 2FA cannot send reminders", half, remind());
  check(
    "a reminder is sent for a license ending soon",
    (await run(admin, remind())).rows[0]?.n === 1,
  );
  check("not again within a day", (await run(admin, remind())).rows[0]?.n === 0);
  check("the customer receives it", (await notices("dave", "license.expiry")) === 1);
  await run(admin, license("dave", null, day(-1)));
  const past = (await one(`select id from public.licenses where expires_on < ${day(0)}`)).id;
  check(
    "expired ones are not included in the bulk send",
    (await run(admin, remind())).rows[0]?.n === 0,
  );
  check("but can be reminded one by one", (await run(admin, remind(past))).rows[0]?.n === 1);
  check(
    "reminders are written to the activity log",
    (await scalar(
      "select count(*)::int from public.admin_activity_log where action = 'license.reminder'",
    )) === 4,
  );

  // ── invoices ───────────────────────────────────────────────────────
  const invoice = (orderRef, status = "draft") =>
    `insert into public.invoices (order_id, user_id, amount, status)
     values ('${orderRef}', '${USERS.erin}', 1, '${status}')`;
  const setInvoice = (changes, orderRef = order1) =>
    `update public.invoices set ${changes} where order_id = '${orderRef}' and status <> 'void'`;
  await rejects("no invoice without an agreed amount", admin, invoice(order2), /agreed amount/);
  await rejects("no invoice is born paid", admin, invoice(order1, "paid"), /draft or issued/);
  await allowed("admin drafts an invoice", admin, invoice(order1));
  const drafted = await one(`select * from public.invoices where order_id = '${order1}'`);
  check(
    "customer and amount come from the order, not from the request",
    drafted.user_id === USERS.dave && Number(drafted.amount) === 1000 && drafted.issued_at === null,
  );
  check("the number comes from the sequence", /^INV-\d{4}-\d{5}$/.test(drafted.invoice_number));
  check("the customer cannot see the draft", (await count(dave, "invoices")) === 0);
  await rejects(
    "only one open invoice per order",
    admin,
    invoice(order1),
    /invoices_one_per_order_idx/,
  );
  await rejects("a draft cannot jump to paid", admin, setInvoice("status = 'paid'"), /cannot move/);
  await rejects("the amount never changes", admin, setInvoice("amount = 1"), /never change/);
  await rejects(
    "the owner never changes",
    admin,
    setInvoice(`user_id = '${USERS.erin}'`),
    /never change/,
  );
  await refused("a customer cannot issue it", dave, setInvoice("status = 'issued'"));
  await refused("admin without 2FA cannot issue it", half, setInvoice("status = 'issued'"));
  await allowed("admin issues it", admin, setInvoice("status = 'issued'"));
  check(
    "the customer sees the issued invoice",
    (await count(dave, "invoices", "issued_at is not null")) === 1,
  );
  check("another customer does not", (await count(erin, "invoices")) === 0);
  check("and is told", (await notices("dave", "invoice.issued")) === 1);
  await rejects("paid needs a method", admin, setInvoice("status = 'paid'"), /payment method/);
  await rejects(
    "paid needs a verified payment",
    admin,
    setInvoice("status = 'paid', payment_method = 'bank_transfer'"),
    /verified payment/,
  );
  await run(
    admin,
    `insert into public.order_payment_records (order_id, method, reference, verified)
    values ('${order1}', 'bank_transfer', 'T-9', true)`,
  );
  await allowed(
    "admin marks it paid",
    admin,
    setInvoice("status = 'paid', payment_method = 'bank_transfer', payment_reference = 'T-9'"),
  );
  check(
    "the payment date is set by the database",
    (await scalar(
      `select paid_at is not null from public.invoices where order_id = '${order1}'`,
    )) === true,
  );
  await rejects(
    "a paid invoice is not edited",
    admin,
    setInvoice("payment_reference = 'other'"),
    /no longer be edited/,
  );
  await rejects(
    "a paid invoice stays while the order stands",
    admin,
    setInvoice("status = 'void'"),
    /cannot move/,
  );
  check(
    "invoice history has each step",
    (await count(admin, "invoice_status_history", `invoice_id = '${drafted.id}'`)) === 3,
  );
  check(
    "the customer cannot read that history",
    (await count(dave, "invoice_status_history")) === 0,
  );
  check("nor can admin without 2FA", (await count(half, "invoice_status_history")) === 0);
  await refused(
    "nobody writes it by hand",
    admin,
    `insert into public.invoice_status_history (invoice_id, new_status) values ('${drafted.id}', 'paid')`,
  );

  await run(admin, invoice(order3));
  await allowed("a draft can be voided", admin, setInvoice("status = 'void'", order3));
  check(
    "a voided draft stays hidden",
    (await count(dave, "invoices", `order_id = '${order3}'`)) === 0,
  );
  await allowed("and the order can be invoiced again", admin, invoice(order3, "issued"));

  await run(admin, invoice(order4, "issued"));
  await allowed(
    "the order is cancelled",
    admin,
    `update public.orders set status = 'cancelled' where id = '${order4}'`,
  );
  check(
    "its open invoice is voided with it",
    (await scalar(`select status::text from public.invoices where order_id = '${order4}'`)) ===
      "void",
  );
  check(
    "the customer still sees that it was cancelled",
    (await count(dave, "invoices", `order_id = '${order4}' and status = 'void'`)) === 1,
  );
  await rejects("a cancelled order cannot be invoiced", admin, invoice(order4), /cancelled order/);

  // ── support tickets ────────────────────────────────────────────────
  const ticketFor = (orderRef, licenseRef) =>
    `insert into public.support_tickets (order_id, license_id, subject, description)
     values (${orderRef ? `'${orderRef}'` : "null"}, ${licenseRef ? `'${licenseRef}'` : "null"},
       'Private words', 'A description long enough to pass.')`;
  await allowed(
    "customer opens a ticket about their order and license",
    dave,
    ticketFor(order1, soon),
  );
  await rejects(
    "not about another customer's order",
    dave,
    ticketFor(erinOrder, null),
    /cannot be linked|row-level security/,
  );
  await rejects(
    "not about another customer's license",
    erin,
    ticketFor(null, soon),
    /cannot be linked/,
  );
  const mine = await one(`select * from public.support_tickets where user_id = '${USERS.dave}'`);
  check(
    "the team is told, without the customer's words",
    (await scalar(`select count(*)::int from public.notifications where ticket_id = '${mine.id}'
      and type = 'ticket.new' and user_id = '${USERS.admin}' and link is null
      and title || coalesce(body, '') not like '%Private words%'`)) === 1,
  );
  const reply = (body, internal = false) =>
    `insert into public.ticket_replies (ticket_id, body, is_internal)
     values ('${mine.id}', '${body}', ${internal})`;
  await run(admin, reply("staff only note", true));
  check(
    "an internal note is invisible to the customer",
    (await count(dave, "ticket_replies")) === 0,
  );
  check("and sends no notice", (await notices("dave", "ticket.reply")) === 0);
  await run(admin, reply("public answer"));
  check("a public reply is visible", (await count(dave, "ticket_replies")) === 1);
  check(
    "and notifies with a link to the ticket",
    (await scalar(
      `select link from public.notifications where user_id = '${USERS.dave}' and type = 'ticket.reply'`,
    )) === `/dashboard/support/${mine.ticket_number}`,
  );
  await refused(
    "a customer cannot set the priority afterwards",
    dave,
    `update public.support_tickets set priority = 'critical' where id = '${mine.id}'`,
  );
  await refused(
    "admin without 2FA cannot change the status",
    half,
    `update public.support_tickets set status = 'resolved' where id = '${mine.id}'`,
  );
  await run(
    admin,
    `update public.support_tickets set status = 'waiting_customer' where id = '${mine.id}'`,
  );
  check("a status change notifies the customer", (await notices("dave", "ticket.status")) === 1);
  await run(dave, reply("here is more detail"));
  check(
    "the customer's answer reopens the ticket",
    (await scalar(`select status::text from public.support_tickets where id = '${mine.id}'`)) ===
      "open",
  );
  check(
    "and the team is told",
    (await scalar(`select count(*)::int from public.notifications where ticket_id = '${mine.id}'
      and type = 'ticket.reply' and user_id = '${USERS.admin}'`)) === 1,
  );
  await refused(
    "another customer cannot close it",
    erin,
    `update public.support_tickets set status = 'closed' where id = '${mine.id}'`,
  );
  check("another customer reads no replies", (await count(erin, "ticket_replies")) === 0);
  await allowed(
    "the customer closes it",
    dave,
    `update public.support_tickets set status = 'closed' where id = '${mine.id}'`,
  );
  check(
    "the team hears of it",
    (await scalar(`select count(*)::int from public.notifications where ticket_id = '${mine.id}'
      and type = 'ticket.closed'`)) === 1,
  );
  await refused("no reply on a closed ticket", dave, reply("late"));
  await allowed(
    "admin opens a ticket for a customer",
    admin,
    `insert into public.support_tickets (user_id, order_id, subject, description)
     values ('${USERS.erin}', '${erinOrder}', 'Follow up', 'Opened by our team for you.')`,
  );
  check("the customer is told", (await notices("erin", "ticket.new")) === 1);

  const frank = await newUser("frank", "f1");
  for (let i = 0; i < 5; i += 1) await run(frank, ticketFor(null, null));
  check("five tickets an hour are accepted", (await count(frank, "support_tickets")) === 5);
  await rejects("the sixth is refused", frank, ticketFor(null, null), /too_many_tickets/);
  const busy = (
    await one(`select id from public.support_tickets where user_id = '${USERS.frank}' limit 1`)
  ).id;
  const spam = `insert into public.ticket_replies (ticket_id, body) values ('${busy}', 'again')`;
  for (let i = 0; i < 20; i += 1) await run(frank, spam);
  check(
    "twenty replies in ten minutes are accepted",
    (await count(frank, "ticket_replies")) === 20,
  );
  await rejects("the next is refused", frank, spam, /too_many_replies/);

  // ── notifications stay private and cannot be rewritten ─────────────
  check(
    "a customer reads only their own notices",
    (await count(erin, "notifications", `user_id <> '${USERS.erin}'`)) === 0,
  );
  await refused(
    "a customer cannot repoint a notice",
    dave,
    "update public.notifications set ticket_id = null, link = '/x'",
  );

  // ── wishlist takes services, addresses keep one default ────────────
  const serviceId = (
    await one(`insert into public.services (slug, title, status)
      values ('wish-service', 'Wish Service', 'published') returning id`)
  ).id;
  const wish = (columns, values) =>
    `insert into public.wishlist_items (${columns}) values (${values})`;
  await allowed("customer saves a service", dave, wish("service_id", `'${serviceId}'`));
  await rejects(
    "but not twice",
    dave,
    wish("service_id", `'${serviceId}'`),
    /wishlist_items_unique_idx/,
  );
  const otherService = (
    await one(`insert into public.services (slug, title, status)
      values ('wish-service-2', 'Wish Service Two', 'published') returning id`)
  ).id;
  await allowed("and a second service", dave, wish("service_id", `'${otherService}'`));
  check(
    "the two older wishlist rules are gone",
    (await scalar(`select count(*)::int from pg_constraint where conrelid = 'public.wishlist_items'::regclass
      and conname in ('wishlist_items_check', 'wishlist_items_user_id_product_id_server_id_key')`)) ===
      0,
  );
  await allowed("and a server", dave, wish("server_id", `'${serverId}'`));
  await rejects(
    "one row is one item",
    dave,
    wish("server_id, service_id", `'${serverId}', '${serviceId}'`),
    /one_item_check/,
  );
  await rejects("a row needs an item", dave, wish("created_at", "now()"), /one_item_check/);
  check("another customer sees no saved items", (await count(erin, "wishlist_items")) === 0);

  const address = (line) =>
    `insert into public.addresses (full_name, phone, line1, city, is_default)
     values ('Dave', '03001234567', '${line}', 'Karachi', true)`;
  await allowed("first default address", dave, address("One"));
  await allowed("a second default takes over", dave, address("Two"));
  check(
    "only one is the default",
    (await count(dave, "addresses", "is_default")) === 1 &&
      (await count(dave, "addresses", "is_default and line1 = 'Two'")) === 1,
  );
  await allowed(
    "switching back works",
    dave,
    "update public.addresses set is_default = true where line1 = 'One'",
  );
  check(
    "still one default",
    (await count(dave, "addresses", "is_default and line1 = 'One'")) === 1 &&
      (await count(dave, "addresses", "is_default")) === 1,
  );
  await refused(
    "no address for someone else",
    dave,
    `insert into public.addresses (user_id, full_name, phone, line1, city)
     values ('${USERS.erin}', 'Dave', '03001234567', 'x', 'y')`,
  );
  check(
    "master.sql still runs a third time with this data",
    (await db.exec(master).then(
      () => true,
      (error) => error.message,
    )) === true,
  );
}

// ── every table, against a stranger, a visitor and an admin without the code ──
{
  // What the public pages read. Everything else is private: a new table is private until listed.
  const PUBLIC = new Set([
    "blog_posts",
    "categories",
    "clients",
    "faqs",
    "page_sections",
    "pages",
    "partners",
    "product_images",
    "products",
    "server_images",
    "servers",
    "services",
    "site_settings",
  ]);
  const mallory = "00000000-0000-4000-8000-0000000000ff";
  await db.query("insert into auth.users (id, email) values ($1, 'mallory@example.test')", [
    mallory,
  ]);
  const stranger = {
    role: "authenticated",
    claims: { sub: mallory, role: "authenticated", aal: "aal2" },
  };
  const halfAdmin = as("admin", "aal1");

  /** Like run(), but nothing it does is kept. */
  async function probe(actor, query, params = []) {
    await db.exec("begin");
    try {
      await db.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify(actor.claims),
      ]);
      await db.exec(`set local role ${actor.role}`);
      const result = await db.query(query, params);
      return { rows: result.rows, count: result.affectedRows ?? 0 };
    } catch (error) {
      return { error: error.message, rows: [], count: 0 };
    } finally {
      await db.exec("rollback");
    }
  }

  const columns = new Map();
  for (const row of await sql(`select table_name, column_name from information_schema.columns
    where table_schema = 'public' order by table_name, ordinal_position`)) {
    columns.set(row.table_name, [...(columns.get(row.table_name) ?? []), row.column_name]);
  }
  const empty = [];
  for (const [table, names] of columns) {
    const first = names[0];
    const owned = names.includes("user_id");
    // Rows that are not the caller's own.
    const others = (id) => (owned ? ` where user_id is distinct from '${id}'` : "");
    const total = (await db.query(`select count(*)::int as n from public.${table}`)).rows[0].n;

    for (const [who, actor, id] of [
      ["a visitor", visitor, null],
      ["another customer", stranger, mallory],
      ["an admin without the code", halfAdmin, USERS.admin],
    ]) {
      // A customer's new account has rows of its own (profile, role).
      const mine =
        id && owned ? others(id) : id && table === "profiles" ? ` where id <> '${id}'` : "";
      if (!PUBLIC.has(table)) {
        const seen = await probe(actor, `select count(*)::int as n from public.${table}${mine}`);
        check(
          `${table}: ${who} reads nothing`,
          Boolean(seen.error) || seen.rows[0].n === 0,
          `sees ${seen.rows[0]?.n}`,
        );
      } else if (names.includes("status")) {
        const seen = await probe(
          actor,
          `select count(*)::int as n from public.${table} where status::text <> 'published'`,
        );
        const hidden = table === "categories" ? true : Boolean(seen.error) || seen.rows[0].n === 0;
        check(`${table}: ${who} sees no drafts`, hidden, `sees ${seen.rows[0]?.n}`);
      }
      // Without a filter, so that only the rules for changing apply: no more than the caller's
      // own rows may be touched.
      const key = owned ? "user_id" : table === "profiles" ? "id" : null;
      const own =
        id && key
          ? (
              await db.query(`select count(*)::int as n from public.${table} where ${key} = $1`, [
                id,
              ])
            ).rows[0].n
          : 0;
      const changed = await probe(actor, `update public.${table} set ${first} = ${first}`);
      check(
        `${table}: ${who} changes nothing of others`,
        changed.count <= own,
        `${changed.count} rows`,
      );
      const removed = await probe(actor, `delete from public.${table}`);
      check(
        `${table}: ${who} deletes nothing of others`,
        removed.count <= own,
        `${removed.count} rows`,
      );

      // Planting a copy of someone else's row. A visitor may send a contact request.
      if (total && !(table === "contact_requests")) {
        const row = (
          await db.query(
            `select to_jsonb(t) as j from public.${table} t${id ? others(id) : ""} limit 1`,
          )
        ).rows[0]?.j;
        if (row && !(table === "profiles" && row.id === id)) {
          if (names.includes("id") && typeof row.id === "string" && table !== "profiles")
            row.id = crypto.randomUUID();
          const planted = await probe(
            actor,
            `insert into public.${table} overriding system value
            select * from jsonb_populate_record(null::public.${table}, $1::jsonb)`,
            [JSON.stringify(row)],
          );
          // A "duplicate key" answer would mean the security rules had let the row through.
          check(
            `${table}: ${who} cannot insert another's row`,
            (Boolean(planted.error) && !/duplicate key/.test(planted.error)) || planted.count === 0,
            planted.error ?? "inserted",
          );
        }
      }
    }
    if (!total && !PUBLIC.has(table)) empty.push(table);
  }
  check("every private table had rows to hide", empty.length === 0, `empty: ${empty.join(", ")}`);
}

console.log(`${passed} checks passed, ${failures.length} failed`);
if (failures.length) {
  console.error(failures.map((f) => `  FAIL ${f}`).join("\n"));
  process.exit(1);
}
