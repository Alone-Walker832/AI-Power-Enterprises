# AI Power Enterprises

Website of AI Power Enterprises, enterprise IT services in Pakistan: <https://www.aipowerent.net>

- Plan and phases: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
- Audit: [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md)

## Stack today

TanStack Start (React 19), Vite, Tailwind CSS v4, shadcn/ui, deployed on Vercel.
Migration to Next.js is Phase 1 of the plan.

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
```

## Environment variables

Set them in `.env.local` locally and in Vercel project settings for production. Never commit real values.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | AI chatbot, server only. Without it the chatbot uses built-in answers |
| `GEMINI_MODEL` | Optional model override |
| `VITE_GA_ID` | Optional Google Analytics 4 ID. The CSP in `vercel.json` must also allow Google Analytics |

## Where things live

| Path | Contents |
|---|---|
| `src/routes/` | Pages and the `/api/chat` endpoint |
| `src/data/companyData.ts` | Company details and page content |
| `src/lib/chatbot.ts` | Built-in chatbot answers |
| `src/lib/assistant.server.ts` | What the AI assistant is allowed to say |
| `vercel.json` | Security headers and caching |

## Forms

The contact form has no backend yet. It prepares the enquiry and the visitor sends it by WhatsApp or email.

## Lovable

The repository is still connected to Lovable until Phase 1. Do not rewrite pushed git history while connected.
