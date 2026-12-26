# AI Power Enterprises — Execution Plan

Audit: [AUDIT_REPORT.md](AUDIT_REPORT.md) · Last updated: 26 December 2026

## Status

| Phase | Name | Status |
|---|---|---|
| 0 | Urgent live fixes | Committed on `phase-0-live-fixes`, not merged to `main` |
| 1 | Next.js migration and design system | Built on `phase-1-nextjs`, **not merged to `main`**: the live site is still the old version |
| 2 | Supabase database | Built on `phase-2-supabase`; SQL (0001–0009) run on the real project; **not merged to `main`** |
| 3 | Authentication and security | Built and pushed on `phase-3-auth`; **not yet tried against the real Supabase project** |
| 4 | Admin dashboard | **Built on `phase-4-admin`; not yet tried against the real Supabase project** |
| 5 | Public dynamic pages | **Built on `phase-5-public` (from `phase-4-admin`); not yet tried against the real Supabase project** |
| 5+ | Premium redesign and Phase 5 follow-up | **Built on `phase-5-premium` (from `phase-5-public`); not yet tried against the real Supabase project** |
| 6 | Orders and commerce | **Built on `phase-6-orders` (from `phase-5-premium`); not yet tried against the real Supabase project** |
| 7 | Client dashboard and support | **Built on `phase-7-support` (from `phase-6-orders`); not yet tried against the real Supabase project** |
| 8 | SEO, performance, security review, launch | **Built on `phase-8-launch` (from `phase-7-support`); not yet tried against the real Supabase project or on Vercel** |

No phase starts until the previous one is approved.

## Locked decisions

1. Full migration to Next.js App Router (latest stable). Existing URLs, content, design intent, SEO metadata, JSON-LD, sitemap and robots are preserved. Lovable is disconnected before Phase 1.
2. **No public prices** on any card, page, cart, checkout, slip or invoice. "Price to be discussed" until the admin records an agreed amount after contacting the customer. No price filter or price sort. This replaces the price items in the feature PDF.
3. Order statuses, admin controlled: `Pending Approval → Contacted → Approved → Payment Pending → Paid → Processing → Completed`, or `Cancelled`. For Cash on Delivery the admin may move `Approved → Processing` and mark `Paid` on delivery.
4. Payment: Easypaisa, JazzCash, Bank Transfer, COD. Manual verification only. No fake gateway.
5. Karachi is called **Head Office**, never "headquarter".
6. AI chatbot uses the Gemini API. The key stays on the server; built-in answers are the fallback.
7. Secrets live only in `.env.local` and Vercel settings. No notes or `.txt` files in the repository.
8. Google Business Profile is configured outside the website. We provide correct structured data and consistent name, address and phone. The right-side panel cannot be guaranteed.
9. **Exactly three offices:** Karachi (Head Office), Islamabad, Lahore. No "8 hubs" or "8 offices" claim anywhere. No invented addresses or phone numbers.
10. **Header order**, desktop and mobile: Home, Services (dropdown), Servers, SLA Support, About, Clients, Contact, Request Quote, theme toggle. Servers and SLA Support are never inside the dropdown. URLs do not change.
11. **Server catalog approved to publish:** the recovered Dell and HPE models, specifications, design, cards and filters, without prices.
12. `GEMINI_API_KEY` is optional and server-side only. The chatbot must work without it.
13. **No content is loaded into the database from code.** The SQL creates structure and security only; the owner enters every server, product, service and text through the dashboard.

### Confirm with client

- [ ] TODO: street address (and phone, if separate) of the Islamabad and Lahore offices. Only the city names are shown until then.
- [ ] TODO: field support in Multan, Faisalabad, Peshawar, Gilgit and Quetta is still accurate. The text and `areaServed` keep these cities as coverage, not as offices.
- [ ] TODO: "Founded 2025" against "10+ years" in chatbot answers; "Trusted by 1,000+ businesses"; permission to list client names.
- [ ] TODO: RAID, condition, stock and photos for each server model. The recovered data does not contain them.
- [ ] TODO: catalog wording says Dell "12th Gen through 17th Gen" and "Gen9 → Gen17", but the data also lists older generations (for example 9th Gen).
- [ ] TODO: the home page CCTV slide is a promotional graphic with its own text; replace with a real photo if one exists.
- [ ] TODO: Easypaisa, JazzCash and bank account details (before Phase 6).
- [ ] TODO: the Karachi address reads "Plot No. ZCC KECHSU"; confirm the spelling before launch.
- [ ] TODO: claims in the page text and chat answers: "100+ Skilled IT Professionals", "Fluke-certified", "TIA-942", proposals within 24 hours, 4 working hours onsite, government clients, certified partnerships and partner logos, named escalation contacts, air-gapped or immutable backups.
- [ ] TODO: whether invoices need tax details (registration numbers, sales tax). None are printed today.
- [ ] TODO: sender address for sign-in emails (SMTP) and the Google account that owns the OAuth client.

Decided: `/servers` shows the recovered catalog first with all earlier service sections below it, one `H1`, and the earlier title, description and JSON-LD.

## Every phase

- **Done means:** `npm run typecheck`, `npm run lint` and `npm run build` pass, the acceptance criteria below are met, and results are reported as they are.
- **Report:** what changed, files, tests and results, manual steps, next phase, risks and open confirmations.
- **Git:** work happens on a phase branch. The assistant commits and pushes that branch after typecheck, lint and build pass, only when asked to. It never pushes `main`. A merge to `main` deploys to production, so the owner is reminded first.
- **Rollback:** Vercel → Deployments → previous deployment → Instant Rollback; then `git revert` the phase commit. Never rewrite pushed history.

## Database rules (Phase 2 onward)

- One new file per change in `supabase/migrations/`; an applied file is never edited.
- `supabase/master.sql` is generated by `scripts/build-master-sql.mjs`, never written by hand.
- Re-runnable: `if not exists`, `create or replace`, `drop policy if exists` before `create policy`, guarded enum creation. No content seeds.
- `npm run db:test` runs `master.sql` in PGlite (Postgres inside Node) and checks row level security. Supabase auth and storage are imitated, so the checks below are also run on the real project.
- RLS is enabled in the same file that creates each table. Totals, amounts and statuses are set by the server or database only.
- Back up before running on a database that holds real data. Schema rollback is a new forward migration.

---

## Phase 0 — Urgent live fixes (done)

| Deliverable | Acceptance |
|---|---|
| Contact form no longer claims a request was received | Visitor gets WhatsApp and email buttons with the details filled in |
| Stats counter | Shows `100+`, `3`, `30 Mins`, `24/7 × 365` |
| Three offices | Pages, header, footer, FAQ, chatbot, metadata show Karachi (Head Office), Islamabad, Lahore; no "8 hubs" left |
| Google Map allowed by CSP | Map renders with the security headers applied |
| Chatbot matching and Gemini endpoint | "I want a quote", "what is your pricing plan" give pricing; "which brands" gives partners; works without a key |
| Encoding, hero LCP image, hydration-safe particles | No broken characters; first hero image preloaded and eager |
| Head Office wording, toasts, cleanup, safe updates, README | 0 lint errors, 0 known vulnerabilities |

**Manual:** commit and push; add `GEMINI_API_KEY` in Vercel when available; test on live: send one enquiry by WhatsApp and one by email, check homepage numbers, the three offices, contact map, chatbot questions, light and dark theme on a phone.
**Risks:** the form still depends on the visitor pressing send (fixed in Phase 2). The chat rate limit is per server instance, so set a quota limit on the Gemini key.

## Phase 1 — Next.js migration and design system

**Deliverables**
- All 12 pages on Next.js with the same URLs, sections and copy; `/api/chat` as a route handler.
- **Server catalog restored:** 82 models (77 Dell, 5 HPE) on `/servers`, detail pages at `/servers/[slug]` (slug = recovered model id). Recovered design and filters kept exactly: brand filter, Dell form-factor tabs, model search. Data and assets are copied into the repository; nothing reads a local path.
- Every card and detail page supports an image gallery and: model, generation, form factor, CPU, RAM, DIMM slots, storage, RAID, iDRAC (iLO on HPE), condition, stock, description, specs, featured, status. Unknown values are not invented; the field is left empty and hidden. Without a photo the recovered front-panel illustration is shown.
- Header in the order of locked decision 10. Servers is removed from the Services dropdown (desktop and mobile); SLA Support stays a top-level item.
- Design system: type scale, spacing, colour tokens, reusable section, card and hero components, mobile layout, `next/image`, smooth scrolling.
- Metadata, canonicals, JSON-LD (single `WebSite` node), sitemap, robots, security headers.

**Acceptance:** every old URL returns 200 with equal or better title, description, canonical and JSON-LD; page-by-page content comparison shows nothing missing; no layout breaks at 360, 768 and 1366 px; Lighthouse results reported.
**SQL:** none.
**Manual:** Lovable is disconnected; review and approve the Vercel preview; set the Vercel framework to Next.js.
**Risks:** SEO regression, visual drift. **Rollback:** keep production on the old deployment until approval.

### Phase 1 result

Done on `phase-1-nextjs`: 12 pages and 82 server pages on Next.js, `/api/chat`, new header order, catalog with gallery support, metadata, JSON-LD (one `WebSite` node), sitemap (94 URLs), security headers.

Left for before or during Phase 8:
- [x] Animations moved to CSS and the `motion` library removed from the Next.js app: 40–55 KB less JavaScript (gzip) on every page; most pages are now server components.
- [ ] Confirm the phone speed gain with Lighthouse on an idle machine or the Vercel preview (the local test machine was too slow to give reliable numbers).
- [x] Colour contrast meets WCAG AA on every page in light and dark themes; heading order on `/services` fixed; favicon, logo and partner images compressed; correctly sized app icons added.
- [ ] Deeper move of the older pages onto shared section and card components.
- [x] TanStack and Lovable files and their packages deleted (on `phase-2-supabase`).

## Phase 2 — Supabase database

| File | Contents |
|---|---|
| `0001_foundation.sql` | extensions, enums, helper functions |
| `0002_users.sql` | profiles, roles, addresses, recovery codes |
| `0003_catalog.sql` | categories, products, product images, services, stock movements |
| `0004_servers.sql` | servers, server images |
| `0005_content.sql` | pages and sections, blog, partners, clients, FAQs, site settings |
| `0006_commerce.sql` | carts, wishlist, coupons, orders, items, status history, internal notes, invoices |
| `0007_support.sql` | licenses, support tickets, replies, contact requests |
| `0008_system.sql` | notifications, admin activity log |
| `0009_storage.sql` | image buckets and policies |

`npm run db:master` builds `supabase/master.sql` (33 tables, no rows). The contact form saves to `contact_requests`; without Supabase it hands over to WhatsApp or email and says the enquiry was not sent.

### Security rules enforced by the database
- Visitors read only published content, may send a contact request, and can read no request, user or order.
- Customers see only their own records. They cannot set an order's amount or status (they may cancel before approval), change their role, or read internal notes and replies.
- **Admin rights need the admin role and the authenticator code.** A password alone opens nothing.
- Every admin change is written to a log that the API cannot edit or delete.
- Contact requests are limited to 5 an hour per email address and 30 a minute in total.
- Image buckets are public by exact link, cannot be listed, accept JPEG, PNG, WebP and AVIF up to 5 MB, and only an admin can write.

### Where data comes from
| Entered by the owner in the dashboard (Phase 4) | Created by the system |
|---|---|
| Company details, pages and SEO text, FAQs | Contact requests (from the website form) |
| Categories, servers and images, products and images, services | Customer profiles and roles (on sign-up) |
| Blog, partners, clients, coupons | Orders and tickets (from customers) |
| Agreed amounts, invoices, licenses, stock | Order history, stock totals, activity log |

Only two things are done directly in Supabase: running `master.sql`, and creating the first admin account (Phase 3 script).

The public website keeps showing its current built-in content. In Phase 5 each section switches to the database only when the admin turns it on, so nothing disappears while the database is still empty.

### Set up on the real project
1. Create a Supabase project (region close to Pakistan, for example Mumbai or Singapore).
2. SQL Editor: paste all of `supabase/master.sql`, run it, then **run it again**. Both runs must succeed.
3. Run these checks:
```sql
select count(*) as tables, count(*) filter (where not c.relrowsecurity) as without_rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r';          -- expect 33 and 0 on a new project
select id, public, file_size_limit from storage.buckets order by id;   -- 4 buckets
select count(*) from public.servers;                                    -- 0
begin; set local role anon; select * from public.orders; rollback;      -- expect "permission denied"
```
4. Put the project URL and keys in `.env.local` and in Vercel (the values there now are placeholders), then redeploy.
5. Send one enquiry from the site and check it in Table Editor → `contact_requests`.

**Until the Phase 4 dashboard exists, new enquiries are visible only in the Table Editor, so someone must check it.** There is no email alert yet.
**Risks:** free-tier projects pause when idle and keep limited backups.

## Phase 3 — Authentication and security

**Built:** customer sign-up, sign-in, email confirmation, forgot and reset password, Google sign-in (button appears once switched on in Supabase), show/hide password and strength meter, account area with profile and address. Admin sign-in under `ADMIN_PATH`: password, then authenticator code; recovery codes; forced authenticator setup when none exists; security log. `scripts/create-admin.mjs`.
**Migration:** `0010_auth_functions.sql` (throttle counters, role and admin-profile audit, server key rights). Recovery codes use `mfa_recovery_codes` from 0002.

### Who enforces what
| Rule | Enforced by |
|---|---|
| Admin data needs the admin role **and** the authenticator (aal2) | Database, `private.is_admin()` |
| A customer cannot change roles or see another customer | Database grants and policies |
| Admin pages and actions work only under `ADMIN_PATH` | Proxy, and again inside every page and action |
| Code asked again after 12 hours | Admin pages and actions |
| Sign-in, sign-up, reset, code and recovery attempts limited | Database counters (hashed), plus Supabase Auth's own limits |
| Session cookies `HttpOnly`, `Secure`, `SameSite=Lax` | Server; no Supabase code runs in the browser |

The hidden path only keeps the sign-in page out of sight. Password, authenticator and database policies are the protection.

**Tested locally:** `npm run db:test`, `npm run test:routes`, and browser runs of every flow against a stand-in for Supabase Auth on the real `master.sql`. **Not tested:** the real Supabase Auth service, real emails, Google sign-in.

### Set up on the real project
1. SQL Editor: run `supabase/master.sql` (safe on the database that already has 0001–0009).
2. Authentication → URL Configuration: Site URL `https://www.aipowerent.net`; redirect URLs `https://www.aipowerent.net/**`, `http://localhost:3000/**` and the Vercel preview pattern `https://*-saadi-collection.vercel.app/**`.
3. Authentication → Sign In / Providers → Email: keep "Confirm email" on; minimum password length 10.
4. Authentication → Emails → SMTP Settings: add your own mail server. Without it Supabase emails only the project's own team members, about two an hour, so customers cannot confirm or reset.
5. Email templates (recommended, so links work on any device): in "Confirm signup" use `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`, and in "Reset password" `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`. These point at the Site URL, so keep the default templates while testing on localhost or previews.
6. Google (optional): in Google Cloud create an OAuth client with redirect `https://<project-ref>.supabase.co/auth/v1/callback`, then paste its ID and secret into Supabase → Providers → Google.
7. Set `ADMIN_PATH` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` and Vercel; redeploy.
8. Run `npm run admin:create`, scan the QR code, keep the recovery codes offline.
9. Before early 2027 Supabase retires the old `anon` / `service_role` keys: replace them with the publishable and secret keys, then enable Authentication → Rate Limits → IP address forwarding so limits apply per visitor.

### Check on the real project
```sql
select has_function_privilege('anon', 'public.consume_rate_limit(text,integer,integer)', 'execute');  -- false
select action, created_at from public.admin_activity_log order by id desc limit 10;                   -- sign-ins appear here
```
Then: sign in with the wrong password (generic error); sign in correctly and confirm the console asks for the code; open `/admin` (404); create a customer account and confirm the email arrives.

**Risks:** losing both the phone and the recovery codes needs `npm run admin:create` on a machine with the server key. Built-in email limits block sign-ups until SMTP is set.

## Phase 4 — Admin dashboard

**Deliverables:** stats (orders, agreed amounts, low stock, expiring SLA); products and **servers** CRUD with image gallery (model, generation, form factor, CPU, RAM, DIMM slots, storage, RAID, iDRAC, condition, stock, description, specs, featured, status); services; Sale and SLA categories; blog, partners, clients, FAQs, homepage sections, settings; users block/unblock; inventory alerts (stock below 5); tickets; SLA expiry within 7 days with "Contact Client"; toast on every save, delete and error.
**Migration:** `0011_admin_functions.sql`.
**Acceptance:** add, edit and delete shows on the public page without a redeploy once that section is switched to the database; uploads limited by type and size.
**Manual:** check content and upload real images.

### Phase 4 result

All dashboard sections are built: products, servers, services, categories, blog, partners, clients, FAQs, homepage sections, licenses, orders, customers, tickets, SLA expiry, inventory alerts, enquiries and settings.

**What the website reads today.** Only the server catalog, switched under Settings:

| Setting | Server pages show |
|---|---|
| Built-in catalog (default) | the 82 models in the code |
| Built-in catalog plus dashboard | the built-in models; a published dashboard server with the same address replaces one, new ones are added |
| Dashboard only | exactly the published dashboard servers |

Products, services, blog, partners, clients, FAQs, homepage sections and contact details were only saved at the end of this phase; see the Phase 5 result for what the website shows now.

**Blocking a customer** uses two locks:
1. `profiles.blocked`, with a restrictive row level security policy on every customer table, so an access token already issued can read and write nothing. Account pages sign the person out.
2. A Supabase Auth ban, so they cannot sign in or refresh a session.

Only `admin_set_customer_blocked` changes the flag. Administrator accounts cannot be blocked.

**Other rules:** photos go from the browser to storage through a one-time signed address and are checked again by their content; stock changes only through the stock ledger; an edit is refused if someone else saved first; payment records cannot be edited or deleted; a category with items can be archived, not deleted. `0011` adds a fifth bucket, `site-images`, for partner and client logos.

**Tested locally:** `npm run test:logic`, `npm run db:test`, `npm run test:routes`, and browser runs of every section against real Postgres and PostgREST with stand-ins for Supabase Auth and Storage. **Not tested:** the real Supabase Auth and Storage services.

**Known gap:** `sitemap.xml` lists the built-in server pages only. Before switching to "Dashboard only", note that new dashboard addresses are not listed and removed ones still are (fixed in Phase 5).

### Set up on the real project
1. SQL Editor: run all of `supabase/master.sql`, then run it again. Both runs must succeed.
2. Check:
```sql
select count(*) from pg_tables where schemaname = 'public';                        -- 35
select count(*) from storage.buckets;                                             -- 5
select count(*) from pg_policies where policyname = 'not_blocked';                 -- 15
select has_function_privilege('anon', 'public.admin_dashboard_stats()', 'execute');  -- false
```
3. Sign in to the console and add one test server with a photo; delete it afterwards.
4. Block a test customer, confirm they cannot sign in, then unblock.

**Risks:** free-tier storage is 1 GB, so compress photos before uploading many.

## Phase 5 — Public dynamic pages

**Deliverables:** product listing (search, category, stock badge, non-price sorting, mobile filters); product detail (gallery, quantity, cart, wishlist, related); services listing and detail with "Book Service"; blog; homepage featured products, services, stats, blog, contact preview; first-visit popup; toasts.
**Migration:** `0012_public_content.sql` (adds `services.duration`).
**Acceptance:** no price anywhere; unpublished items return 404; empty and loading states exist.

### Phase 5 result

**When the website reads the database**

| Section | Turns on | Until then |
|---|---|---|
| `/products`, `/products/[slug]` | when a product is published | empty state; no link in the footer |
| `/blog`, `/blog/[slug]` | when a post is published and its date has passed | empty state; no link in the footer |
| `/services`, `/services/[slug]` | Settings → "Services page" set to the dashboard, with at least one published service | the built-in services page |
| Homepage sections from the dashboard | Settings → "Home page" set to the dashboard | the built-in homepage |
| `/servers` | Settings → server catalog (three modes, unchanged) | the 82 built-in models |
| Phone, email, address, hours | when saved under Settings | the built-in details |

Nothing is switched to the dashboard by default.

**Still built in:** the homepage numbers; partners, clients, FAQs and homepage "sections" records are saved but not shown publicly; the buttons on individual built-in service pages, the structured data for the company and the chat assistant use the built-in contact details.

**Also in this phase:** one-click import of the 82 built-in servers (Settings), customer cart and wishlist, `sitemap.xml` generated by the application, and redesigned sign-in and sign-up screens. Products and Blog are linked from the footer, not the header, because the header order is fixed.

**Tested locally:** `npm run test:logic`, `npm run db:test`, `npm run test:routes`, and HTTP and browser runs against the real `master.sql` with a stand-in for Supabase Auth and the Data API. Uploaded photos could not be displayed by the stand-in. **Not tested:** the real Supabase services.

### Set up on the real project
1. SQL Editor: run all of `supabase/master.sql`, then run it again. Both runs must succeed.
2. Check the new column, then what a visitor can read:
```sql
select column_name from information_schema.columns
where table_name = 'services' and column_name = 'duration';   -- one row

begin;
set local role anon;
select status, count(*) from public.products group by status;   -- only published
select status, count(*) from public.services group by status;   -- only published
select status, count(*) from public.servers group by status;    -- only published
select count(*) from public.blog_posts
where status <> 'published' or published_at is null or published_at > now();   -- 0
rollback;
```
3. Run these two one at a time. Both must fail with "permission denied":
```sql
begin; set local role anon; select * from public.orders; rollback;
begin; set local role anon; select * from public.profiles; rollback;
```
4. Publish one test product with a photo, open it on the website, add it to the cart with a customer account, then archive it and confirm its address gives 404.

**Risks:** published changes appear at once when made in the dashboard, but edits made directly in Supabase take up to five minutes. Product structured data has no price, so Google will not show price rich results.

## Phase 5 follow-up — premium redesign

No migration. Every public and sign-in page now shares one design (surfaces, buttons, FAQ and call-to-action blocks, price notices) in both themes.

**New Settings switches** (Settings → "Page content"; all stay on the built-in content until changed): partners, clients, FAQs and homepage numbers. A list set to the dashboard with nothing published keeps showing the built-in one. Homepage numbers are read from "Page sections" of page `/` with keys `stat-1`, `stat-2` and so on: heading is the number, body is the label.

**Contact details** saved under Settings now reach the header, footer, contact page, service and product pages, server pages, the chat assistant, sign-in pages and structured data.

**Email links:** sign-up remembers the page the visitor was on. To carry it to another device too, the Supabase email template needs `&next={{ .RedirectTo }}` (Phase 8).

**Tested locally:** typecheck, lint, `test:logic`, `db:test`, `test:routes`, `npm audit`, HTTP and browser runs against a stand-in for Supabase, and screenshots at 1366 and 360 px in light and dark. **Not tested:** the real Supabase services, real uploaded photos, Lighthouse.

## Phase 6 — Orders and commerce

**Deliverables:** cart and estimator showing "Price to be discussed"; wishlist per user; checkout (name, phone, address, city, payment method); order placed as `Pending Approval` with a clear "our team will contact you" message and redirect; branded printable slip/PDF with order number, items, quantities, customer, date and live status; quotation PDF without prices; admin order management with status, contact, agreed amount and manual payment verification; live status for the client; stock control; coupons in schema and admin only; in-app alerts; email only if configured.
**Migration:** `0013_order_functions.sql`.
**Acceptance:** browser cannot set amount or status; amount appears only after the admin records it; status change shows on the client screen and slip; every change is in the history; no duplicate order numbers.
**Manual:** provide payment account details; set up an email provider if wanted.

### Phase 6 result

**What a customer does:** adds products, servers or services to the cart; prints or downloads a quotation; places the order at `/dashboard/checkout`; gets an order slip with a number, a PDF file and a print view; follows the status under "My orders"; cancels only while the order is pending or contacted. No price appears anywhere until an administrator saves an agreed amount.

**What an administrator does:** filters orders, moves them through the allowed statuses, saves the agreed amount, records and verifies payments by hand, writes internal notes, and manages coupons (kept for later; checkout has no coupon field).

**Rules the database enforces**

| Rule | How |
|---|---|
| An order is created only from the saved cart, all at once | `place_order()`; customers can no longer insert orders or items directly |
| Number, status and amount are never taken from the browser | database sequence and defaults |
| At most 5 orders per account per hour | counted in the database |
| Stock is checked at placement, taken once at approval, returned once on cancellation | trigger with row locks and `stock_movements` |
| Payment steps need an agreed amount; "Paid" and "Completed" need a verified payment record | trigger |
| Amount and payment method are fixed once paid, completed or cancelled | trigger |
| "Approved" goes straight to "Processing" only for Cash on Delivery | trigger |
| Every amount change and status change is kept | `order_amount_history`, `order_status_history` |

**Also:** in-app notices for the team (new order, cancelled by customer) and the customer (received, status, amount). No email is sent: no email provider is configured.

**Limits:** the PDF file cannot write Urdu or other non-Latin text; the page then offers print view only. Built-in servers and services have no database record, so they can be ordered only after they are imported or added in the dashboard. Licenses are not linked to orders yet (Phase 7). Order pages are at `/dashboard/orders/<number>`.

**Tested locally:** typecheck, lint, build, `npm audit`, `test:logic`, `db:test` (includes `master.sql` run again on a database with data), `test:routes`, and HTTP and browser runs against a stand-in for Supabase, with screenshots at 360, 768 and 1366 px in light and dark. **Not tested:** the real Supabase services, two people acting at the same moment (the local database has one connection), the PDF on Vercel.

### Set up on the real project
1. SQL Editor: run all of `supabase/master.sql`, then run it again. Both runs must succeed.
2. Check:
```sql
select count(*) from pg_tables where schemaname = 'public';   -- 36
select has_function_privilege('anon',
  'public.place_order(text,text,text,text,text,text,text,public.payment_method)', 'execute');  -- false
select has_function_privilege('authenticated',
  'public.place_order(text,text,text,text,text,text,text,public.payment_method)', 'execute');  -- true
select tablename, with_check from pg_policies
where policyname in ('orders_create', 'order_items_create');   -- both mention is_admin only
select tgname from pg_trigger
where tgrelid = 'public.orders'::regclass and tgname in
  ('zz_order_rules', 'move_stock', 'record_amount', 'notify_order');   -- four rows
```
3. With a test customer account, place an order for a test product with stock. In the console approve it (stock goes down once), then cancel it (stock comes back once). Delete the test product afterwards.
4. Open the order's PDF on the deployed site and check the logo and text.
5. With a second customer account, open the first customer's order address: it must say the page was not found.

**Risks:** an order request does not reserve stock, so two requests can be placed for the last unit; the second approval is refused with a message.

## Phase 7 — Client dashboard and support

**Deliverables:** home (recent orders, totals; "spent" only when agreed amounts exist), orders, wishlist with move to cart, profile, licenses with expiry, invoices with print/PDF, tickets (subject, category, description, replies), admin ticket and SLA expiry handling.
**Migration:** `0014_support_functions.sql`.
**Acceptance:** one client can never read another's orders, invoices or tickets (tested with two accounts).

### Phase 7 result

**First, a fix on this branch:** every product, server and service page now has a call to action. Database products show "Add to Cart", database services "Book Service", built-in servers and services "Request Quote" (contact form or WhatsApp with the model and page address; nothing is stored).

**What a customer has under `/dashboard`:** overview (recent orders, open tickets, active licenses with the nearest end date, unread updates, and "Total spent" only from paid orders with an agreed amount); orders with a status filter, slip and quotation reprint, and "Raise support ticket"; wishlist with move to cart; profile and address book; licenses with countdown; invoices with print view and PDF; support tickets with replies and close; notifications with an unread badge in the header.

**What an administrator has in the console:** tickets with filters, public replies and internal notes; SLA Expiry with "Contact Client" and manual reminders; invoices (create from an order, issue, mark paid, void); licenses created from an order with service items; a customer page with orders, tickets, licenses, invoices and addresses; a notifications list.

**Rules the database enforces**

| Rule | How |
|---|---|
| An invoice copies customer, amount and currency from its order | trigger; needs an agreed amount and an order that is not cancelled |
| One open invoice per order | unique index |
| `draft → issued → paid`; "paid" needs a payment method and a verified payment record | trigger |
| Customers see their own invoices only after they are issued | row level security |
| Cancelling an order voids its unpaid invoices; a paid one can be voided only after that | triggers |
| A license made from an order belongs to that customer and needs an end date | trigger |
| A ticket can point only at the customer's own order or license | trigger |
| At most 5 new tickets per hour and 20 replies per 10 minutes per customer | counted in the database |
| Internal replies and notes are never readable by customers | row level security |

**Decisions:** PDFs are made when asked for, after an ownership check; no file is stored and no signed link exists to be forwarded. Notifications are in-app only: no email or SMS provider is configured. Expiry reminders are sent by an administrator from SLA Expiry (at most one per license per day); nothing is scheduled.

**Limits:** the PDF cannot write Urdu or other non-Latin text; the page then offers the print view. The invoice is not a tax invoice (see "Confirm with client").

**Tested locally:** typecheck, lint, build, `npm audit`, `test:logic`, `db:test` (includes `master.sql` run again on a database with data), `test:routes`, and a browser run with two customers and an administrator against a stand-in for Supabase, at 360, 768 and 1366 px in light and dark. **Not tested:** the real Supabase services (sign-in, second factor, API), PDFs on Vercel, two people acting at the same moment, email.

### Set up on the real project
1. SQL Editor: run all of `supabase/master.sql`, then run it again. Both runs must succeed.
2. Check:
```sql
select count(*) from pg_tables where schemaname = 'public';   -- 37
select has_function_privilege('anon',
  'public.admin_send_expiry_reminders(uuid)', 'execute');   -- false
select count(*) from pg_trigger where not tgisinternal and tgname in
  ('check_license','notify_license','new_invoice','check_invoice_change','record_invoice_status',
   'void_invoices','check_ticket','notify_ticket','check_reply','after_reply','single_default');   -- 11
select count(*) from pg_indexes where schemaname = 'public' and indexname in
  ('invoices_one_per_order_idx','wishlist_items_unique_idx','addresses_one_default_idx',
   'notifications_unread_idx');   -- 4
select qual from pg_policies
where tablename = 'invoices' and policyname = 'invoices_read';   -- mentions draft and issued_at
```
3. With a test customer: place an order that contains a service. In the console save an agreed amount, create the invoice (the customer must not see it), issue it (now visible), download the PDF, add a verified payment record and mark it paid.
4. Create a license on that order ending within 7 days: it must appear under Licenses for the customer and under SLA Expiry for the team.
5. Open a ticket as the customer, add an internal note and a public reply as the administrator: the customer sees only the reply.
6. With a second customer account, open the first customer's order, invoice and ticket addresses: each must say the page was not found.

## Phase 8 — SEO, performance, security review, launch

**Deliverables:** SEO/AEO/GEO review, dynamic metadata, sitemap, breadcrumbs, FAQ, Organization, LocalBusiness and Service JSON-LD; Core Web Vitals; accessibility and responsive testing; RLS tests, headers, CSP for Supabase, Maps and Analytics, input validation, dependency audit; chatbot tuning; backup and rollback guide.
**Migration:** `0015_hardening.sql` (indexes on 22 foreign keys; no rows inserted).
**Acceptance:** results reported with measured numbers. No promise of zero risk or a fixed search ranking.
**Manual:** verify Google Business Profile at business.google.com (same name, address, phone as the site); submit sitemap in Search Console; point the domain if needed; final approval.

### Phase 8 result

**SEO.** Every public page has one H1, its own title, description, canonical address and share cards. Long server descriptions are shortened for search results. Home links to service sections no longer break when services come from the dashboard. Analytics, when an ID is set, now loads on every public page instead of the home page only. The sitemap lists published pages only; drafts, account and admin pages are never in it. Built-in server pages stay listed in every mode that shows them.

**Structured data.** Organization, WebSite and LocalBusiness appear once per page, with BreadcrumbList, Service, Product, BlogPosting and FAQPage where they apply.
- Only Karachi is a LocalBusiness. Islamabad and Lahore are listed as places by city name, because no address or phone is known.
- Products carry no price or offer, so Google does not show product rich results for them, and its test tool says so. This follows from locked decision 2.

**Speed.** Pages no longer fade in from invisible. On a simulated slow phone the main content of the home page appeared after 4.0–6.0 s before and 2.1–3.4 s after (three loads each, local machine). The form-checking library (113 KB) is no longer sent to pages that do not need it, and off-screen server cards and home sections are laid out only when needed. Largest scripts: 228, 138, 113 KB (72, 37, 39 KB compressed).

Lighthouse, **local machine, not Vercel**, median of the valid runs. Most runs failed to record on this machine, so read these as indications. They were taken before the fade was removed.

| Page | Mobile | Desktop | Valid runs (mobile / desktop) |
|---|---|---|---|
| `/` | 58 | 98 | 1 / 2 |
| `/servers` | not measured | not measured | 0 / 0 |
| `/servers/hpe-dl380-gen10` | 82 | 95 | 2 / 1 |
| `/products` | 80 | 99 | 2 / 1 |
| a product page | 83 | not measured | 3 / 0 |
| `/services` | not measured | not measured | 0 / 0 |
| `/contact` | 81 | 97 | 1 / 2 |
| `/login` | 85 | not measured | 1 / 0 |
| `/dashboard` | 95 | not measured | 2 / 0 |

Accessibility and Best Practices were 100 on every measured page, SEO 100 on public pages. `/login` and `/dashboard` show SEO 66 because they are deliberately hidden from search. An earlier run, before this phase's changes, gave `/servers` 43 on mobile and 71 on desktop: it is the heaviest page (82 cards). Measure again with PageSpeed Insights after launch.

**Security.** Images and connections are allowed only from the site, Supabase, Google Maps and, when switched on, Google Analytics. Visitors can no longer copy a stack trace from the error page. The AI chat has shared limits per visitor and per day. The database test now signs in as a visitor, a stranger and an administrator without the authenticator, and checks every private table for reads, changes, deletes and copied rows. `npm audit`: 0 known vulnerabilities.
- Scripts written inside the page stay allowed (`'unsafe-inline'`): the stricter alternative would make every page render on demand and slow the site.
- Cart, wishlist and dashboard operations check their input with hand-written rules instead of Zod. The database checks them again.
- `Strict-Transport-Security` covers all subdomains of `aipowerent.net`: each one must work over HTTPS.

**Accessibility.** No WCAG A/AA violations found by axe on public, sign-in, account and dashboard pages, light and dark, at 360 and 1366 px. No sideways scrolling at 360, 768 and 1366 px. Menus and the chat window work with the keyboard. Automatic checks do not find every problem.

**Tested locally:** typecheck, lint, build, `test:logic` 30, `db:test` 999, `test:routes` 108, and the customer and administrator flow in a browser (order, payment, invoice, license, ticket, a second customer): 84 checks passed and none failed, but the run was cut short before its last display checks (narrow layout, focus, reduced motion). The accessibility run was made before the last small changes (server page breadcrumb, entrance motion, error page). The contact form and the chat window were not run again on the final build.

**Not tested:** the real Supabase project (sign-in, emails, storage) and the site on Vercel. Preview deployments are behind a Vercel login.

### Content modes and fallbacks

Everything starts on the built-in content. The switches are under **Settings** in the dashboard; the table in the Phase 5 result says what each section reads.

- Server catalog: **Built-in (default)**, **Built-in plus dashboard**, or **Dashboard only**.
- **Do not choose "Dashboard only" until the dashboard catalog is filled and published** (import the 82 built-in servers first, then check `/servers`). On an empty catalog the page would have no servers, and the old server addresses would answer "not found".
- "Services page" and "Home page" each have their own switch. Products and blog appear when something is published.
- If the database cannot be reached, pages keep the last good copy; before the database is set up they show the built-in content.

### Environment variables (names only)

| Variable | Needed for launch |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (server only) |
| `ADMIN_PATH` | Yes (server only; without it there is no admin area) |
| `NEXT_PUBLIC_SITE_URL` | Yes: `https://www.aipowerent.net` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional (server only) |
| `NEXT_PUBLIC_GA_ID` | Optional |

`NEXT_PUBLIC_*` values and the security headers are fixed at build time: redeploy after changing one.

### Set up on the real project (before the merge)

1. Export a backup of the database (see "Backup and rollback").
2. SQL Editor: paste all of `supabase/master.sql`, run it, then **run it again**. Both runs must succeed.
3. Run these checks. The first two must return 0 rows or 0.
```sql
-- foreign keys without an index
select c.conrelid::regclass, c.conname from pg_constraint c
where c.contype = 'f' and c.connamespace = 'public'::regnamespace and not exists
  (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]);
-- tables without row level security
select relname from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;
-- a visitor must be refused ("permission denied")
begin; set local role anon; select * from public.orders; rollback;
```
4. Customer isolation. Create two customer accounts, give each an order and a ticket, then run this once with each email. Every count must be 0.
```sql
begin;
select set_config('request.jwt.claims', json_build_object(
  'sub', (select id from auth.users where email = 'CUSTOMER_EMAIL'),
  'role', 'authenticated', 'aal', 'aal1')::text, true);
set local role authenticated;
select 'profiles' as other_peoples_rows_in, count(*) from public.profiles where id <> auth.uid()
union all select 'addresses', count(*) from public.addresses where user_id <> auth.uid()
union all select 'orders', count(*) from public.orders where user_id <> auth.uid()
union all select 'order_items', count(*) from public.order_items i
  where not exists (select 1 from public.orders o where o.id = i.order_id and o.user_id = auth.uid())
union all select 'order_status_history', count(*) from public.order_status_history h
  where not exists (select 1 from public.orders o where o.id = h.order_id and o.user_id = auth.uid())
union all select 'wishlist_items', count(*) from public.wishlist_items where user_id <> auth.uid()
union all select 'cart_items', count(*) from public.cart_items i
  where not exists (select 1 from public.carts c where c.id = i.cart_id and c.user_id = auth.uid())
union all select 'support_tickets', count(*) from public.support_tickets where user_id <> auth.uid()
union all select 'ticket_replies (others or internal)', count(*) from public.ticket_replies r
  where r.is_internal or not exists
    (select 1 from public.support_tickets t where t.id = r.ticket_id and t.user_id = auth.uid())
union all select 'licenses', count(*) from public.licenses where user_id <> auth.uid()
union all select 'invoices (others or draft)', count(*) from public.invoices
  where user_id <> auth.uid() or status = 'draft'
union all select 'notifications', count(*) from public.notifications where user_id <> auth.uid();
rollback;
```
5. Run it once more with the administrator's email: every count must still be 0 (`aal1`, password only). Change `'aal1'` to `'aal2'` and the counts become larger than 0: only an administrator who passed the authenticator sees other people's rows.
6. Put the variables above in Vercel for **Production and Preview**.
7. Authentication settings and the first administrator: the steps under Phase 3.

### Merge and deploy

Each phase branch already contains the one before it (`main` → `phase-3-auth` → `phase-4-admin` → `phase-5-public` → `phase-5-premium` → `phase-6-orders` → `phase-7-support` → `phase-8-launch`).

**A push to `main` deploys the live site.** Do the database and Vercel steps above first.

- Recommended: one merge of `phase-8-launch` into `main`. It brings every phase.
- Merging each branch in the same order works too, but push `main` only once, after the last merge. Pushing after each one would put half-finished stages live.

```sh
git checkout main && git pull
git merge --no-ff phase-8-launch
git push origin main
```

### After launch

- [ ] `/`, `/servers`, one server page, `/services`, `/products`, `/blog`, `/about`, `/clients`, `/contact`, `/sla` open (200) on `https://www.aipowerent.net`, and `aipowerent.net` redirects to it.
- [ ] `/sitemap.xml` and `/robots.txt` open; `/admin` is "not found"; the admin address is in neither file.
- [ ] Home, contact and one server page pass the [Rich Results Test](https://search.google.com/test/rich-results) and [validator.schema.org](https://validator.schema.org/) without errors.
- [ ] Send the contact form; the enquiry appears under Enquiries.
- [ ] Register, confirm the email, sign in, reset a password.
- [ ] Administrator sign-in asks for the authenticator code.
- [ ] One full order: cart → checkout → order slip and PDF → agreed amount → payment record → invoice.
- [ ] No errors in the browser console; no broken images; the map and the chat work.
- [ ] Run [PageSpeed Insights](https://pagespeed.web.dev/) for `/`, `/servers` and `/contact`, mobile and desktop, and keep the numbers.

### Google Business Profile (by the owner)

The panel Google shows beside search results comes from this profile and Google's own judgement. No code on the site can create it.

1. Open [business.google.com](https://business.google.com) with a company Google account and search for the business first, so a second profile is not created.
2. Name `AI Power Enterprises`, the Karachi address and the phone number exactly as on `/contact`; website `https://www.aipowerent.net`.
3. Choose the closest categories (for example "Computer support and services", with "Computer security service" or "Security system supplier" if they apply).
4. Complete the verification Google offers (video, phone, email or postcard).
5. Add opening hours, services and real photos of the office, team and work.
6. Add Islamabad and Lahore as separate locations only when each has a real street address where staff receive customers.
7. Ask real customers for reviews. Do not write or buy reviews.

### Search Console

1. [search.google.com/search-console](https://search.google.com/search-console): add a **Domain** property for `aipowerent.net` and add the DNS TXT record it gives.
2. Sitemaps → submit `https://www.aipowerent.net/sitemap.xml`.
3. URL inspection → "Request indexing" for `/`, `/servers`, `/services`, `/contact`.
4. After a few weeks read Pages, Core Web Vitals and the enhancement reports. [Bing Webmaster Tools](https://www.bing.com/webmasters) can import the property.

Indexing takes days to weeks, and no position in search results can be promised.

### Backup and rollback

- **Website:** Vercel → Deployments → the last good one → Instant Rollback. Then `git revert -m 1 <merge commit>` on `main` so the next deploy does not bring the fault back. Never rewrite pushed history.
- **Database:** free-plan projects should [export their own data](https://supabase.com/docs/guides/platform/backups) regularly, for example `supabase db dump --db-url "<connection string>" -f backup.sql` (add `--data-only` for a second file with the rows). The Supabase CLI needs Docker for this; without it use `pg_dump` with the same connection string. Keep the files outside the repository: they contain customer data.
- **Photos:** database backups do not contain Storage files. Download the buckets separately and keep the original photos.
- **Schema:** `master.sql` is safe to run again. An applied migration is never edited; a change is undone by a new migration.
