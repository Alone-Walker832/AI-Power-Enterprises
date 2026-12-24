# AI Power Enterprises

Website of AI Power Enterprises, enterprise IT services in Pakistan: <https://www.aipowerent.net>

- Plan and phases: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
- Audit: [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md)

## Stack

Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, deployed on Vercel.

## Run locally

Requires Node.js 22 or newer.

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
npm run db:test   # master.sql in an in-memory Postgres, with security checks
```

## Environment variables

Set them in `.env.local` locally and in Vercel project settings for production. Never commit real values.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Optional. AI chatbot, server only. Without it the chatbot uses built-in answers |
| `GEMINI_MODEL` | Optional model override |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public key; access is limited by row level security |
| `SUPABASE_SERVICE_ROLE_KEY` | Full database access, server only. Used from Phase 3 |
| `NEXT_PUBLIC_GA_ID` | Optional Google Analytics 4 ID. `VITE_GA_ID` still works |

## Where things live

| Path | Contents |
|---|---|
| `src/app/` | Routes, layout, metadata and the `/api/chat` endpoint |
| `src/views/` | Page interfaces |
| `src/content/` | Page titles, descriptions and FAQs |
| `src/components/` | `layout/`, `servers/`, `shared/` and `ui/` components |
| `src/data/companyData.ts` | Company details and shared content |
| `src/data/servers/source.ts` | Server catalog data |
| `src/lib/catalog.ts` | The only way components read the catalog (database in Phase 4) |
| `supabase/migrations/` | Database changes, one file each. `npm run db:master` rebuilds `supabase/master.sql` |
| `next.config.ts` | Security headers and caching |

## Forms

The contact form saves to Supabase through `/api/contact`. If the database is not configured or does not answer, it says the enquiry was not sent and offers WhatsApp and email.
