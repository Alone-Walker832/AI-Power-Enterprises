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
    raw_user_meta_data jsonb not null default '{}'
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
const refused = async (name, actor, sql) => {
  const result = await run(actor, sql);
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

console.log(`${passed} checks passed, ${failures.length} failed`);
if (failures.length) {
  console.error(failures.map((f) => `  FAIL ${f}`).join("\n"));
  process.exit(1);
}
