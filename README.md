# AI Power Enterprises

Website of AI Power Enterprises, enterprise IT services in Pakistan: <https://www.aipowerent.net>

- Plan and phases: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
- Audit: [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md)

## Stack

Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, deployed on Vercel.

## Run locally

Requires Node.js 20.9 or newer.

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
```

## Environment variables

Set them in `.env.local` locally and in Vercel project settings for production. Never commit real values.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Optional. AI chatbot, server only. Without it the chatbot uses built-in answers |
| `GEMINI_MODEL` | Optional model override |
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
| `next.config.ts` | Security headers and caching |

## Previous TanStack version

Kept until the Next.js version is approved: `src/routes/`, `src/router.tsx`, `src/server.ts`,
`src/start.ts`, the matching files directly under `src/components/`, `vite.config.ts` and
`tsconfig.legacy.json`. Run it with `npm run legacy:dev`. New work does not go there.

## Forms

The contact form has no backend yet. It prepares the enquiry and the visitor sends it by WhatsApp or email.
