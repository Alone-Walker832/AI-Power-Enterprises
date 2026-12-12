# MASTER_PLAN.md — AI Power Enterprises
> Phase-by-phase implementation roadmap and deep audit report.
> Generated: 2026-12-12 | Author: Elite Development Team
> **DO NOT delete this file. It is the project memory.**

---

## TABLE OF CONTENTS
1. [Current Architecture Analysis](#1-current-architecture-analysis)
2. [Design & Font System](#2-design--font-system)
3. [SEO, AEO & GEO Strategy](#3-seo-aeo--geo-strategy)
4. [Performance & Speed](#4-performance--speed)
5. [Security Audit](#5-security-audit)
6. [Responsiveness](#6-responsiveness)
7. [Chatbot Audit](#7-chatbot-audit)
8. [Phase-by-Phase Roadmap](#8-phase-by-phase-roadmap)

---

## 1. CURRENT ARCHITECTURE ANALYSIS

### Stack
| Layer | Technology |
|---|---|
| Framework | TanStack Start (SSR/SSG capable) |
| UI Library | React 18 |
| Build Tool | Vite |
| Styling | Tailwind CSS v4 (utility-first with @theme, @layer, @utility) |
| Routing | TanStack Router (file-based, `src/routes/`) |
| Data Fetching | TanStack Query (QueryClient in root context) |
| Animations | Framer Motion (`motion/react`) |
| Icons | Lucide React |
| Component Library | shadcn/ui (radix-ui primitives) |
| Deployment | Vercel (`.vercel/output/`) |

### Routes Inventory
| Route File | URL | Status |
|---|---|---|
| `__root.tsx` | (root layout) | ✅ Good |
| `index.tsx` | `/` | ✅ Good |
| `about.tsx` | `/about` | ✅ Good |
| `services.tsx` | `/services` | ✅ Good |
| `clients.tsx` | `/clients` | ✅ Good |
| `contact.tsx` | `/contact` | ✅ Good |
| `sla.tsx` | `/sla` | ✅ Good |
| `datacenter.tsx` | `/datacenter` | ✅ Good |
| `servers.tsx` | `/servers` | ✅ Good |
| `storage.tsx` | `/storage` | ✅ Good |
| `networking.tsx` | `/networking` | ✅ Good |
| `cctv.tsx` | `/cctv` | ✅ Good |
| `managed-services.tsx` | `/managed-services` | ✅ Good |

### Component Inventory
| Component | Purpose | Quality |
|---|---|---|
| `Navbar.tsx` | Sticky nav with mega-menu | ✅ Excellent - 3-column mega-menu, mobile Sheet |
| `TopHeader.tsx` | Contact strip above navbar | ✅ Good |
| `Footer.tsx` | Site footer | Needs audit |
| `HomePage.tsx` | Main homepage | ✅ Rich - Framer Motion, animated counters |
| `AIChatbot.tsx` | Floating chatbot widget | ⚠️ Basic - needs major upgrade |
| `WhatsAppBtn.tsx` | WhatsApp float button | ✅ Good |
| `NotFound.tsx` | 404 page | ✅ Good |
| `CTASection.tsx` | Call-to-action section | ✅ Reusable |
| `MetricsSection.tsx` | Stats section | ✅ Good |
| `sections/PremiumCard.tsx` | Card component | ✅ Good |
| `sections/PremiumHero.tsx` | Hero component | ✅ Good |
| `sections/Section.tsx` | Section wrapper | ✅ Good |
| `sections/SectionHeading.tsx` | Heading component | ✅ Good |

### What's GOOD ✅
- **Single Source of Truth**: All company data in `src/data/companyData.ts` — 1100+ lines of structured data, schemas, FAQs. Excellent architecture.
- **SEO Foundation**: Root `__root.tsx` has comprehensive OG tags, Twitter Cards, JSON-LD @graph (Organization + WebSite + LocalBusiness). Per-page canonical URLs are properly set on each route.
- **Schema Architecture**: `faqPageSchema()`, `breadcrumbSchema()`, `serviceSchema()` builders are ready. AI crawler allowance in `robots.txt` (GPTBot, ClaudeBot, PerplexityBot, etc.).
- **Performance Setup**: WhatsAppBtn + AIChatbot are `React.lazy()` loaded. Hero LCP image has `fetchPriority: "high"` preload. Scroll behaviour: smooth.
- **Accessibility**: Skip-to-content link, aria labels on interactive elements, focus-visible styles, reduced-motion support.
- **Dark Mode**: Full system-preference + manual toggle, FOUC prevention script.
- **Routing**: Code-split per route via TanStack Router.
- **Typography**: `--font-display` and `--font-sans` CSS variables properly mapped in `@theme`.

### What NEEDS FIXING / Is MISSING ⚠️
1. **Font Change (PRIORITY 1)**: Current fonts are Space Grotesk (headings) + DM Sans (body). User wants GTSol360-style **Inter** font for the entire website (single clean font family like GTSol360.com). Google Fonts link must be updated in `__root.tsx`.
2. **Missing CSS Animation**: `AIChatbot.tsx` uses `animate-border-spin` class (line 148) but this keyframe/utility is **NOT defined** in `styles.css`. The chatbot border animation is broken. Must add it.
3. **Chatbot Intelligence**: `processQuery()` only matches against `chatbotFaqs` (4 items sliced from `faqs`). It has only 3 keyword groups (contact/quote/default). Needs complete rewrite to handle all 8 FAQs + broader keyword coverage.
4. **Contact Form Backend**: The contact form in `contact.tsx` is UI-only. No actual form submission logic (no Formspree, EmailJS, or Vercel serverless). Needs integration.
5. **Missing `og-default.jpg` Optimization**: The file exists in `public/` but its dimensions are unverified (should be 1200×630px for OG compliance).
6. **FAQ Sections on Service Pages**: Schema builders exist but it's not confirmed that every service page (datacenter, cctv, servers, etc.) actually renders a `<FAQSection>` component with FAQ schema. Needs verification.
7. **`animate-border-spin` CSS missing**: Must be added to `styles.css`.
8. **No GA4 ID set**: `VITE_GA_ID` env var is not set so analytics are disabled. Needs documentation for client setup.
9. **TopHeader audit needed**: Not fully read — needs responsiveness check on small screens.
10. **Footer audit needed**: Not fully read — needs link audit and responsiveness check.

---

## 2. DESIGN & FONT SYSTEM

### DECISION: Switching to Inter (GTSol360 Style)
GTSol360.com uses a **single font family — Inter** — across the entire site for both headings and body text. This gives it a clean, professional, modern enterprise feel.

**Current (before Phase 2):**
```css
--font-display: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
--font-sans: "DM Sans", ui-sans-serif, system-ui, sans-serif;
```
Google Fonts URL: `Space+Grotesk:wght@500;600;700&family=DM+Sans:wght@400;500;600`

**Target (after Phase 2) — GTSol360 style:**
```css
--font-display: "Inter", ui-sans-serif, system-ui, sans-serif;
--font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
```
Google Fonts URL: `Inter:wght@400;500;600;700;800&display=swap`

### Implementation Plan for Fonts
1. Update Google Fonts `<link>` in `src/routes/__root.tsx` (preconnect + preload + stylesheet)
2. Update `--font-display` and `--font-sans` in `src/styles.css` `@theme inline` block
3. Keep all heading styles (`font-display` usages) — Inter at weight 700/800 looks equally premium
4. Inter weights needed: 400 (body), 500 (medium), 600 (semibold), 700 (bold), 800 (extrabold for heroes)

### Typography Scale (to maintain or enhance)
| Element | Current Class | Weight to use with Inter |
|---|---|---|
| H1 hero | `font-display text-5xl-7xl font-bold` | 800 or 700 |
| H2 section | `font-display text-3xl-4xl font-bold` | 700 |
| H3 card | `font-display text-xl-2xl font-semibold` | 600 |
| Body | `font-sans text-base` | 400 |
| Medium UI | `font-sans font-medium` | 500 |
| Eyebrow | `eyebrow` utility (text-xs tracking-widest) | 700 |

---

## 3. SEO, AEO & GEO STRATEGY

### Current Status: STRONG ✅
The project already has an excellent SEO foundation. Here's the complete audit:

#### ✅ Already Implemented
- **Meta Tags**: `title`, `description`, `keywords`, `author`, `publisher`, `robots`, `googlebot`, `referrer`
- **Open Graph**: `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` (1200×630), `og:image:type`, `og:image:width`, `og:image:height`, `og:image:alt`, `og:locale`
- **Twitter Cards**: `twitter:card` (summary_large_image), `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`
- **Canonical URLs**: Per-page self-referencing canonicals on every route (intentionally NOT in root)
- **JSON-LD @graph**: Organization + WebSite + LocalBusiness in root
- **Per-page JSON-LD**: WebPage + BreadcrumbList + ItemList on homepage; FAQPage + breadcrumbs on about/contact
- **Geo Meta**: `geo.region`, `geo.placename`, `geo.position`, `ICBM`
- **PWA Meta**: `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-touch-icon`, `site.webmanifest`
- **Robots.txt**: Comprehensive with AI crawler allowances (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.)
- **Sitemap**: 13 URLs with correct priorities and frequencies
- **Schema Builders**: `faqPageSchema()`, `breadcrumbSchema()`, `serviceSchema()`, `organizationKnowsAbout[]`, `organizationOfferCatalog`
- **AEO Signals**: `knowsAbout` on Organization schema = topical authority for AI Overviews

#### ⚠️ Needs Improvement / Verification
| Issue | Fix |
|---|---|
| Service pages FAQ schema | Verify every service page (datacenter, cctv, etc.) emits `faqPageSchema()` in its `head()` |
| `og-default.jpg` dimensions | Confirm it's exactly 1200×630px; re-export if not |
| `site.webmanifest` | Audit icon paths and `theme_color` match `#0A192F` |
| GA4 not configured | Document `VITE_GA_ID` setup for client |
| Some pages may miss `twitter:site` tag | Add `@aipowerent` once Twitter account exists |
| `lastmod` in sitemap | Update to current date |

#### AEO (Answer Engine Optimization) Checklist
- [x] FAQPage schema builder exists
- [x] Organization `knowsAbout` array (16 topics)
- [x] `hasOfferCatalog` on Organization
- [x] AI crawler bots explicitly allowed in robots.txt
- [ ] FAQ sections visible in HTML on service pages (not just schema — AI crawlers also read visible text)
- [ ] Concise, question-answer format text blocks on each service page

#### GEO (Generative Engine Optimization) Checklist
- [x] Geo coordinates in schema + meta
- [x] City-level `areaServed` on LocalBusiness
- [x] 8 hub cities listed
- [ ] Each service page should mention specific cities served
- [ ] "AI Power Enterprises is located at..." type sentences for LLM training signal

---

## 4. PERFORMANCE & SPEED

### Current State
| Item | Status |
|---|---|
| Lazy loading: Chatbot + WhatsApp | ✅ Done |
| LCP preload (hero-datacenter.jpg) | ✅ Done |
| Smooth scroll | ✅ Done |
| `fetchPriority: "high"` on LCP | ✅ Done |
| Code splitting (per-route) | ✅ TanStack Router does this |
| Font preconnect | ✅ Done (fonts.googleapis.com + fonts.gstatic.com) |

### Optimization Opportunities (Phase 3)
| Task | Priority | Impact |
|---|---|---|
| Convert `.jpg`/`.jpeg` partner logos to WebP | Medium | LCP/TBT reduction |
| Add `loading="lazy"` + `decoding="async"` to below-fold images | High | LCP improvement |
| Add `width`/`height` attributes to all `<img>` tags | High | CLS prevention |
| Verify Vite `build.rollupOptions` for optimal chunking | Medium | JS bundle size |
| Font display: `swap` on Google Fonts URL | High | FOUT prevention |
| Remove unused shadcn/ui components from bundle | Low | Bundle size |
| Check `animate-border-spin` — currently undefined (broken animation) | High | Bug fix |
| Framer Motion: use `viewport={{ once: true }}` on all animations | Medium | Re-render prevention |

---

## 5. SECURITY AUDIT

### Current State
| Item | Status | Notes |
|---|---|---|
| CSRF Middleware | ⚠️ Not in `server.ts` | `server.ts` only wraps SSR handler; `createCsrfMiddleware` not visible |
| Secure Headers | ⚠️ Not visible in codebase | Vercel handles some headers via `vercel.json` |
| Input Validation (contact form) | ⚠️ Client-side only | No server-side validation visible |
| XSS Prevention | ✅ React JSX escapes by default | No `dangerouslySetInnerHTML` in user-facing sections |
| SQL Injection | ✅ N/A | No database in use |
| Secrets in codebase | ✅ None found | `VITE_GA_ID` via env var — correct |
| HTTPS | ✅ Vercel enforces HTTPS | |
| `.vercel/` blocked in robots.txt | ✅ Done | |

### Recommendations
1. Add `vercel.json` with security headers: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`
2. Contact form: Use Formspree (no backend needed) with client-side honeypot field to block bots
3. Rate-limit form submissions on the client side (disable submit button for 3s after submit)
4. Sanitize chatbot input length (currently unlimited `userQuery` string)

---

## 6. RESPONSIVENESS

### Current State
| Breakpoint | Status |
|---|---|
| Mobile (< 640px) | Needs verification per component |
| Tablet (640px–1024px) | Needs verification |
| Desktop (1024px–1280px) | Needs verification |
| Wide (> 1280px) | Likely fine given `max-w-7xl` containers |

### Known Potential Issues
| Component | Potential Issue |
|---|---|
| `Navbar.tsx` | Mobile Sheet works but `xl:hidden` threshold may leave gap on 1024–1280px screens |
| `HomePage.tsx` | Hero section with animated words — test on 375px (iPhone SE) |
| Mega-menu | `w-[min(calc(100vw-2rem),62rem)]` — verify on tablet (768px) |
| `AIChatbot.tsx` | `bottom-24 right-6` fixed position — may overlap WhatsApp button on mobile |
| `TopHeader.tsx` | Contact info strip — may overflow on < 375px screens |
| Service pages | Grid layouts need mobile verification |

### Action Plan (Phase 3)
- Go through every route page and test at 375px, 768px, 1024px, 1440px
- Fix any text overflow, broken grids, or stacked layouts
- Ensure tap targets are min 44×44px on mobile

---

## 7. CHATBOT AUDIT

### Current State: BASIC ⚠️

**Current Capability:**
- Matches from `chatbotFaqs` (only 4 items — a `.slice(0, 4)` of the full 8-item `faqs` array)
- 3 extra keyword groups: "contact/phone/email", "quote/price/cost", fallback
- Matching logic: simple substring `.includes()` — will miss "What is SLA response?" if user types "response time"
- No multi-turn context
- No smart keyword extraction
- No WhatsApp quick-action button in responses
- No link buttons in bot responses

**Bugs:**
- `animate-border-spin` CSS class used at line 148 but **NOT defined** in `styles.css` → border animation is broken

### Target State (Phase 4)
1. **Use ALL 8 FAQs** from `faqs` array (not just 4)
2. **Keyword matrix**: Map 30+ keywords to responses covering: SLA, CCTV, servers, datacenter, networking, storage, managed services, pricing, contact, locations, partners, working hours, response times
3. **Quick-action buttons in responses**: "Call Now", "WhatsApp Us" with proper links
4. **Fix `animate-border-spin`**: Add keyframe to `styles.css`
5. **Input sanitization**: Max 500 character limit
6. **Show all FAQ quick buttons** after first response (not just pre-interaction)
7. **Human tone**: No robotic "I am an AI" — write as a helpful support agent

---

## 8. PHASE-BY-PHASE ROADMAP

### PHASE 1 ✅ — COMPLETE
> Advanced Audit & Master Plan Generation
> Status: **This document is the deliverable.**

---

### PHASE 2 — Foundation, Fonts, SEO & Global Setup

**Objective:** Switch to Inter font (GTSol360 style), verify/strengthen SEO, add missing CSS utility, minor security headers.

**Files to touch:**
| File | Change |
|---|---|
| `src/routes/__root.tsx` | Update Google Fonts link: remove Space Grotesk + DM Sans, add Inter (400;500;600;700;800) |
| `src/styles.css` | Update `--font-display` and `--font-sans` to Inter. Add `animate-border-spin` keyframe + utility. |
| `public/vercel.json` OR `vercel.json` | Add security headers (X-Frame-Options, X-Content-Type-Options, CSP, Referrer-Policy) |
| `public/site.webmanifest` | Verify theme_color and icons |
| `public/sitemap.xml` | Update `lastmod` to 2026-12-12 |

**Rules:**
- Do NOT remove fake testimonials
- Do NOT break any routes
- Do NOT change the color system
- Keep all existing JSON-LD schema

---

### PHASE 3 — UI/UX, 100% Responsiveness & Speed

**Objective:** Pixel-perfect mobile/tablet/desktop. Performance optimizations. Premium UI polish.

**Files to touch:**
- All component files (`Navbar.tsx`, `Footer.tsx`, `TopHeader.tsx`, `HomePage.tsx`, `AIChatbot.tsx`)
- All route files (verify each page at 375/768/1024/1440px)
- `src/styles.css` (any missing responsive utilities)
- Asset optimization (partner logos WebP, `loading="lazy"` attributes)

**Key tasks:**
- Fix chatbot/WhatsApp button z-index overlap on mobile
- Fix `xl:hidden` navbar gap on 1024–1280px screens
- Add `width`/`height` to all `<img>` tags to prevent CLS
- Verify Framer Motion animations use `once: true` in viewport

---

### PHASE 4 — Chatbot, AEO Content & Final Page Polish

**Objective:** Fully intelligent chatbot. Per-page FAQ sections with schema. AEO/GEO text blocks.

**Files to touch:**
| File | Change |
|---|---|
| `src/components/AIChatbot.tsx` | Complete processQuery() rewrite with 30+ keyword handlers, all 8 FAQs, WhatsApp CTAs in responses |
| `src/routes/datacenter.tsx` | Add FAQ section + JSON-LD FAQPage schema |
| `src/routes/cctv.tsx` | Add FAQ section + JSON-LD FAQPage schema |
| `src/routes/servers.tsx` | Add FAQ section + JSON-LD FAQPage schema |
| `src/routes/storage.tsx` | Add FAQ section + JSON-LD FAQPage schema |
| `src/routes/networking.tsx` | Add FAQ section + JSON-LD FAQPage schema |
| `src/routes/managed-services.tsx` | Add FAQ section + JSON-LD FAQPage schema |
| `src/routes/sla.tsx` | Verify FAQ section exists |
| `src/routes/about.tsx` | Verify FAQ section exists |

**Chatbot keyword matrix plan:**
```
"sla" / "response time" / "30 min"      → SLA answer + "Get SLA Quote" button
"cctv" / "camera" / "surveillance"      → CCTV answer + WhatsApp CTA
"server" / "compute" / "blade"          → Server answer
"datacenter" / "data centre" / "rack"   → Data Centre answer
"storage" / "san" / "nas" / "backup"    → Storage answer
"network" / "cabling" / "wifi"          → Networking answer
"managed" / "monitoring" / "helpdesk"   → Managed Services answer
"contact" / "phone" / "call" / "email"  → Contact info
"quote" / "price" / "cost" / "rate"     → Quote CTA
"location" / "office" / "address"       → Office address
"cities" / "pakistan" / "karachi"       → Hub cities
"partner" / "cisco" / "dell" / "hp"     → Partner info
"hours" / "working" / "open"            → Working hours
"about" / "who are you" / "company"     → Company overview
```

---

### PHASE 5 — Final Verification, Testing & Delivery

**Objective:** Complete QA checklist. No TypeScript errors. Everything verified.

**Checklist:**
- [ ] Inter font loading correctly on all pages (check Network tab)
- [ ] No Space Grotesk or DM Sans requests in Network tab
- [ ] `animate-border-spin` animation working on chatbot
- [ ] All routes load without 404 or errors
- [ ] OG tags verified (use opengraph.xyz tester)
- [ ] JSON-LD validated (schema.org validator)
- [ ] Sitemap accessible at `/sitemap.xml`
- [ ] Robots.txt accessible at `/robots.txt`
- [ ] Fake testimonials intact (do NOT remove)
- [ ] Contact form UI intact
- [ ] Dark mode toggle works
- [ ] Mobile navigation (Sheet) opens/closes correctly
- [ ] WhatsApp button and chatbot do not overlap on mobile
- [ ] TypeScript: `npm run typecheck` passes with 0 errors
- [ ] Build: `npm run build` completes without errors
- [ ] Security headers visible in response headers

---

## IMPORTANT CONSTRAINTS (All Phases)
1. **Never remove fake testimonials** — client explicitly wants them kept
2. **Never break existing routes** — test after every change
3. **Never change the color system** (navy/electric/sky palette is correct)
4. **Never commit/push to GitHub** — client does it manually after review
5. **Never auto-merge** — always wait for client approval
6. **Keep `companyData.ts` as single source of truth** — don't hardcode company info in components
7. **Lovable integration**: This project is connected to Lovable. Do not force-push or rebase/amend published commits.

---

*End of MASTER_PLAN.md*
