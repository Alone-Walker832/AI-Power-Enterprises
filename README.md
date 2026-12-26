# AI Power Enterprises

Website of AI Power Enterprises, enterprise IT services in Pakistan: <https://www.aipowerent.net>

- Plan and phases: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
- Audit: [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md)

## Stack

Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, deployed on Vercel.

## Run locally

Requires Node.js 22.18 or newer.

```sh
npm ci
cp .env.example .env.local   # then fill in values
npm run dev
```

## Checks

```sh
npm run typecheck
npm run lint
npm run build
npm run test:logic    # the dashboard's rules: form checks, dates, search, image types
npm run db:test   # master.sql in an in-memory Postgres, with security checks
npm run test:routes   # after a build: admin path, sign-in redirects, nothing secret in the browser
```

## Administrator account

With the Supabase values in `.env.local` and `supabase/master.sql` already run:

```sh
npm run admin:create
```

It asks for the email and password in the terminal, shows the authenticator QR code and prints one-time recovery codes. Run it again to change the password or replace a lost authenticator. Sign in at the site address followed by the value of `ADMIN_PATH`.

## Environment variables

Set them in `.env.local` locally and in Vercel project settings for production. Never commit real values.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Optional. AI chatbot, server only. Without it the chatbot uses built-in answers |
| `GEMINI_MODEL` | Optional model override |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public key; access is limited by row level security |
| `SUPABASE_SERVICE_ROLE_KEY` | Full database access, server only: throttling, recovery codes, security log, admin script |
| `ADMIN_PATH` | Secret address of the admin sign-in, server only. Empty switches the admin area off |
| `NEXT_PUBLIC_SITE_URL` | Address used in sign-in emails |
| `NEXT_PUBLIC_GA_ID` | Optional Google Analytics 4 ID. `VITE_GA_ID` still works |

## Where things live

| Path | Contents |
|---|---|
| `src/app/(site)/` | Public website pages |
| `src/app/(auth)/`, `src/app/dashboard/` | Customer sign-in pages and account |
| `src/app/admin/` | Admin sign-in and console, served only under `ADMIN_PATH` |
| `src/proxy.ts` | Hides `/admin`, keeps the session fresh |
| `src/lib/auth/` | Sign-in rules, throttling, recovery codes and security log |
| `src/views/` | Page interfaces |
| `src/content/` | Page titles, descriptions and FAQs |
| `src/components/` | `layout/`, `servers/`, `shared/` and `ui/` components |
| `src/data/companyData.ts` | Company details and shared content |
| `src/data/servers/source.ts` | Server catalog data |
| `src/lib/catalog.ts` | The only way components read the server catalog: built in, merged or database, chosen in the dashboard under Settings |
| `src/lib/public-data.ts` | Cached, published-only reads for products, services, blog and contact details |
| `src/lib/admin/`, `src/components/admin/` | Dashboard rules, actions and screens |
| `src/lib/dashboard/`, `src/components/dashboard/` | Customer account: licenses, invoices, tickets and notifications |
| `supabase/migrations/` | Database changes, one file each. `npm run db:master` rebuilds `supabase/master.sql` |
| `next.config.ts` | Security headers and caching |

## Forms

The contact form saves to Supabase through `/api/contact`. If the database is not configured or does not answer, it says the enquiry was not sent and offers WhatsApp and email.
