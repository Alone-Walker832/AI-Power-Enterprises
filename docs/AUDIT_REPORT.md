# AI Power Enterprises — Website Audit Report

**Date:** 23 December 2026
**Scope:** is repo ka code, config, production build, aur live site (www.aipowerent.net) ke HTTP responses aur headers.
**Plan:** agla kaam [PROJECT_PLAN.md](PROJECT_PLAN.md) mein hai.

> **Update (Phase 0 ke baad):** ye report Phase 0 se pehlay ki haalat batati hai. C1, C2, C3, H1, H2, H5, M1, M2, M3 aur M5 ki unused files theek ho chuki hain. Baqi masail baad ke phases mein hain. Report ke baad ye bhi pata chala ke purana server catalog repo mein nahi tha; wo Recycle Bin se `D:\AIPE-recovered-2026-12-23\` mein bacha liya gaya hai.
>
> **Update (Phase 1):** website ab `phase-1-nextjs` branch par Next.js par hai, aur server catalog (82 models) repo mein aa gaya hai. Section 2 purani (TanStack) haalat batata hai.

## 1. Khulasa

Website abhi **static marketing site** hai: 12 pages, achhi SEO buniyad, build aur typecheck pass. **Backend, database, login, dashboard, products, cart, orders, blog — kuch bhi mojood nahi.** Features wali PDF mein "Fully functional (Supabase)" likha hai, lekin is code mein aisa kuch nahi hai. Client ko ye baat saaf honi chahiye.

Live site par kuch serious bugs hain jinhein dynamic kaam se pehlay theek karna chahiye.

## 2. Abhi website kis par bani hai

| Cheez | Technology |
|---|---|
| Framework | TanStack Start (React 19) — SSR + prerender. **Next.js nahi hai** |
| Build | Vite 8 + Nitro (Vercel preset) |
| Styling | Tailwind CSS v4 + shadcn/Radix components |
| Animation | motion |
| Hosting | Vercel |
| Data | Sab kuch `src/data/companyData.ts` aur page files mein hardcoded |
| Editor link | Repo Lovable se connected hai (`AGENTS.md`) |

### Next.js par jana chahiye?

**Meri recommendation: haan, Next.js (latest stable, App Router), aur abhi.**

TanStack Start ghalat nahi hai — auth, database aur dashboard us par bhi ban sakte hain. Next.js behtar is liye hai:

- Dashboard se product/blog badalne par sirf wahi public page dobara banta hai (on-demand revalidation). Speed aur SEO dono bachtay hain.
- Image optimisation built-in hai. PDF mein bhi Next.js ke features maange gaye hain (Image, Middleware, ISR, Turbopack).
- Supabase auth ke liye zyada mature examples aur support — client project handover ke liye aasan.
- `vite.config.ts` ke comments ke mutabiq is project mein prerender pehlay khali pages bana chuka hai.

Cost: 12 pages ko port karna parega (design components wahi rahenge, URLs wahi rahenge). Backend abhi bana hi nahi, is liye **migration ka sab se sasta waqt yahi hai**.

Shart: migration ke baad Lovable editor is project ko edit nahi kar sakega. Pehlay Lovable ka GitHub connection band karna hoga.

## 3. Masail — ahmiyat ke hisab se

### Critical (live site par asar)

| # | Masla | Saboot | Asar |
|---|---|---|---|
| C1 | **Contact form kahin data nahi bhejta**, phir bhi "Request received" dikhata hai | `src/routes/contact.tsx` `onSubmit` — sirf state reset | Har lead zaya. Customer samajhta hai request pohanch gayi |
| C2 | **Homepage stats mein "24/7 × 365" ki jagah "247365"** aur "30 Mins" ki jagah "30" | `src/components/HomePage.tsx` `AnimatedCounter` — tamam non-digits hata deta hai, aur `min` check capital "Mins" ko nahi pakarta | Homepage par ghalat number |
| C3 | **Contact page ka Google Map block hota hai** | `vercel.json` CSP mein `frame-src` nahi, is liye `default-src 'self'` lagta hai. Live header mein yahi CSP hai | Map load nahi hoga |

### High

| # | Masla | Saboot |
|---|---|---|
| H1 | Chatbot ghalat jawab deta hai. Test: "I want a quote" → Networking (`want` mein `wan`); "what is your pricing plan" → Networking (`plan` mein `lan`); "which brands" → Greeting (`which` mein `hi`) | `AIChatbot.tsx` substring matching |
| H2 | Homepage ghalat image preload karta hai (datacenter ~210 KB), jabke pehli dikhne wali SLA image `loading="lazy"` hai — LCP slow | `routes/index.tsx`, `HomePage.tsx` |
| H3 | Main JavaScript 1.04 MB (276 KB gzip) ek hi file mein | production build |
| H4 | Maujooda CSP (`connect-src 'self'`, `script-src 'self'`) Supabase calls aur Google Analytics dono ko rok degi | `vercel.json` |
| H5 | Dependencies: 13 vulnerabilities (2 critical, 2 high). Critical dono (`vite`, `cross-spawn`) build/dev tools mein hain | `npm audit` |

### Medium

| # | Masla |
|---|---|
| M1 | Lint fail: 72 errors (70 formatting, 2 irregular whitespace) |
| M2 | `__root.tsx` mein encoding kharab hai (`Loadingâ€¦`, `âœ“ Copied`) — error screen aur loader par nazar aa sakta hai |
| M3 | Hero particles `Math.random()` se bante hain: server aur browser mein alag values (hydration mismatch) |
| M4 | Page files 700–1030 lines, ek jaisa SEO aur section code baar baar |
| M5 | 7 unused files: `CTASection`, `MetricsSection`, `PremiumCard`, `Section`, `SectionHeading`, `lib/assets`, `lovable-error-reporting`. 46 UI components mein se pages sirf 11 seedha use karte hain |
| M6 | Images optimise nahi: HPE banner 386 KB, logo 224 KB, `favicon.svg` 371 KB |
| M7 | Homepage JSON-LD mein `WebSite` node do dafa |

### Content jo client se confirm karwana hai

| Sawal | Detail |
|---|---|
| Offices | **Confirm ho gaya (24 Dec 2026):** 3 offices — Karachi (Head Office), Islamabad, Lahore. Site par "8 hubs" wale claims badal diye gaye. Islamabad aur Lahore ke addresses abhi client se chahiye. |
| Experience | Company `founded: 2025`, lekin chatbot "10+ years" kehta hai |
| Claims | "Trusted by 1,000+ businesses" aur 5 stars; client list mein HBL, JazzCash, Nestlé waghera. Saboot/permission confirm karein |

## 4. Jo achha hai (barqarar rahega)

- Har page par ek title, ek description, ek canonical aur ek H1 (build output mein check kiya)
- JSON-LD: Organization, LocalBusiness, Service, FAQ, Breadcrumb
- `sitemap.xml` build par banta hai; `robots.txt` AI crawlers ko allow karta hai
- Security headers (HSTS, X-Frame-Options, CSP) live par mojood
- Light/dark theme, skip link, focus styles, reduced-motion support
- Company data zyada tar ek file mein — database seed karna aasan

## 5. PDF features ka status

| Feature | Status | Phase |
|---|---|---|
| Signup, login, Google OAuth, forgot password | Nahi | 3 |
| Protected routes, roles, session, profile | Nahi | 3 |
| Password toggle aur strength, pro login design | Nahi | 3 |
| Admin hidden URL + authenticator 6-digit code | Nahi | 3 |
| WhatsApp + chatbot har page par fixed | Hai (dono bottom-right; PDF mein WhatsApp bottom-left) | 0 |
| Chatbot (rule-based, Grok ready) | Hai, matching kharab (H1) | 0 / 8 |
| Hero, Why Choose Us, service cards | Hai | 1 |
| Animated counters | Hai, bug C2; "clients, projects, uptime" wale numbers nahi | 0 / 4 |
| Contact preview | Sirf CTA | 5 |
| Contact page | Hai, form aur map toote hue (C1, C3) | 0 |
| Featured products, listing, filters, detail | Nahi | 5 |
| Services listing/detail, "Book Service" | Sirf static pages | 5 |
| Blog (dashboard se) | Nahi | 4 / 5 |
| Cart, estimator, quotation PDF | Nahi | 6 |
| Checkout (Easypaisa, JazzCash, Bank, COD), live order status | Nahi | 6 |
| Coupons, stock, wishlist | Nahi | 6 |
| Client dashboard: home, orders, wishlist, profile | Nahi | 7 |
| Licenses, invoices, support tickets | Nahi | 7 |
| Admin: stats, products, services, categories | Nahi | 4 |
| Admin: orders, users, tickets, SLA expiry, inventory, settings | Nahi | 4 / 6 / 7 |
| Notification popup, toast messages | Nahi | 5 |
| RLS on all tables | Database hi nahi | 2 |
| SEO / AEO / GEO | Achhi buniyad | 8 |
| Image optimisation, lazy loading | Adhoora | 1 |
| Google par right side business profile | Code se nahi banta (neeche) | 8 |

### Google Business Profile ke bare mein

PDF ki screenshot wala right-side panel **website ka hissa nahi hai**. Wo Google Business Profile se aata hai: client apne business ko business.google.com par register aur verify karega. Hum website par sahi structured data aur same naam/address/phone denge. Panel dikhana Google ka faisla hai — guarantee koi nahi de sakta. Isi tarah "100% SEO" ya "hack ka zero risk" ki guarantee bhi mumkin nahi; hum best practices se risk kam se kam karte hain.

## 6. Security — aap ke karne walay kaam

1. Project folder ke bahar `github token alonewalker AIPE.txt` mein token plain text mein rakha hai (maine file nahi kholi). GitHub par ye token **revoke** karein, naya banayein, aur password manager mein rakhein.
2. `security.txt` aur `push and deploy.txt` mein agar koi password/secret hai to wahan se hata dein (ye bhi maine nahi kholi).
3. `.env.local` git mein nahi jata, aur us mein Supabase values abhi placeholder hain — ye theek hai.

## 7. Cleanup jo ho chuka hai

- Hataye: khali folders (`nextjs/`, `legacy-tanstack/`, `supabase/`, `docs/`, `src/lib/supabase/`), purana build output aur cache, `nextjs/node_modules`, `nextjs/.env.local` (root wali file ki exact copy)
- Hataye, backup `D:\AIPE-backup-2026-12-23\` mein: `_detached.txt`, `_detached.txt.err`, `AIPE- Folders aur Files structure.txt`, `MASTER_PLAN.md`, `DELIVERY_CHECKLIST.md`
- `node_modules` adhoora tha (typecheck aur lint chal nahi rahe thay) — `npm ci` se dobara install kiya
- **Source code, design aur content mein koi tabdeeli nahi ki.**

## 8. Kya check nahi hua

Browser mein visual aur mobile responsive testing, Lighthouse score, aur live form/map ko click karke test karna. C1–C3 code aur live headers se sabit hain; aap live site par khud bhi dekh sakte hain.
