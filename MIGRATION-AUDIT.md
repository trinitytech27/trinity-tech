# Trinity Tech: WordPress Migration Audit (Phase 1)

- **Audited:** commit `88de2e1` on `main` (pink/violet dusk theme, Mount Fuji hero, WebGL glass-lens Tools scene, GSAP pinned scenes).
- **Repository:** `trinitytech27/trinity-tech` (public).
- **Date:** 2026-12-12.
- **Scope:** read-only. No production data, DNS, Vercel settings or Supabase objects were changed.

Every statement below was checked against the source code, not the README. Where the README disagrees with the code or with the live database, the code and database win, and the difference is listed in §9.

The live Supabase project was inspected **read-only**: table list, row counts, policies, buckets and advisors. One `SELECT` confirmed the owner UID exists. Nothing was written.

---

## 1. Current architecture

```
Browser (React 18 SPA, Vite build in dist/)
   │  same-origin fetch("/api/...")
   ▼
Vercel ── vercel.json rewrites ─▶ static pre-rendered HTML per route (scripts/seo.mjs)
   │
   └─ /api/* ─▶ api/[...path].mjs  (one Node.js serverless function)
                   │
                   ├─ default ─▶ server/handler.mjs  (all business logic, ~2,000 lines)
                   │               ├─ Supabase (service-role client + owner-JWT client)
                   │               ├─ Gmail SMTP (nodemailer, port 465), Resend HTTPS fallback
                   │               └─ OpenAI Chat Completions (Spideyy AI)
                   │
                   └─ only if STUDIO_EDGE_URL set AND path is not sensitive AND no SMTP vars
                       ─▶ proxy to Supabase Edge Function "studio" (wraps the SAME handler.mjs)

Admin browser additionally:
   supabase-js (publishable key) ─▶ Realtime channel on studio_enquiries (RLS-gated by owner JWT)
```

Key facts:

1. **The backend is one Node function, not Supabase Edge Functions.** `server/handler.mjs` does all the work: validation, rate limiting, authentication, emails and AI.
2. **The `studio` Edge Function is a thin Deno wrapper** around that same `handler.mjs`, in `supabase/functions/studio/index.ts`. **It is not deployed** on the live Supabase project: `list_edge_functions` returns `[]`. `api/[...path].mjs` sends every sensitive path (`/api/enquiry`, `/api/track`, `/api/chat`, `/api/admin`, `/api/spideyy`) to the local handler anyway. So in production, **only Vercel's Node runtime executes backend code**.
3. **Supabase is used as a database, auth provider, storage and realtime.** The browser never queries tables directly, except the owner's realtime subscription.

## 2. Technology stack (verified in `package.json`)

| Layer | Technology | Version |
|---|---|---|
| UI | React, react-dom | 18.3.1 |
| Router | react-router-dom (BrowserRouter) | 7.18.4 |
| Build | Vite, @vitejs/plugin-react, TypeScript | 6.4.4 / 4.7.0 / 5.9.3 |
| Motion | GSAP + ScrollTrigger | 3.15.0 |
| Smooth scroll | Lenis (desktop `pointer: fine` only, off for reduced motion) | 1.1.20 |
| 3D | three.js (only in `Starfield.tsx`, lazy chunk) | 0.170.0 |
| WebGL | Hand-written WebGL2 glass lens (`glassLens.ts`, no library) | — |
| Icons | lucide-react | 0.475.0 |
| Backend SDK | @supabase/supabase-js | 2.118.0 |
| Email | nodemailer (Gmail SMTP 465); Resend REST fallback | ^10.2.1 |
| AI | OpenAI Chat Completions over `fetch` (default `gpt-4o-mini`) | — |
| Tests | `node --test` + @electric-sql/pglite (in-process Postgres) | 7 test files |
| Fonts | Google Fonts CDN (Cinzel, Playfair Display, Inter, Outfit, Space Grotesk, JetBrains Mono); @fontsource-variable/manrope listed | — |
| Runtime | Node ≥ 22 (build + Vercel function) | — |
| Image tooling | sharp (dev only, `scripts/assets.mjs`) | 0.35.5 |

`npm run build` = `tsc --noEmit && vite build && node scripts/seo.mjs`. One manual chunk splits out React.

## 3. Feature inventory

### A. Public routes (`src/App.tsx`)

| URL | Component | Data source | Notes |
|---|---|---|---|
| `/` | `Home.tsx` | `site.projects` (API) + `content.ts` | Intro overlay (sessionStorage `sxd-intro`, skipped for reduced motion, ~4.1 s). Sections in order: HeroFrame (Fuji hero), ToolsJourney (WebGL lens), ProjectQueue, Statement, LayerStack, TeamAtom, BookingWave, Homepage AI console. |
| `/work` | `pages/WorkPage.tsx` | `site.projects` + `content.ts` (`prototypes`, `deliverables`) | 4 live projects + prototype shelf |
| `/work/:slug` | `CaseStudy` in `App.tsx` | `site.projects` (must be `published`) | Device mock-ups, story, features, "Visit Live Site". Retired slug `yuva-shakti` is filtered twice (server and client). |
| `/services` | `pages/ServicesPage.tsx` | `content.ts` only | GSAP scenes |
| `/about` | `pages/AboutPage.tsx` | `content.ts` only (`brand`, `team`, `values`, `audiences`) | |
| `/project` | `Contact.tsx` + `booking.ts` | `booking.ts` (`SITE_TYPES`, add-ons, prices in ₹) | 5-step enquiry wizard (type → features → design → details → contact). `?category=` preselects a type. |
| `/contact` | `pages/ContactPage.tsx` | `content.ts` (`publicFaqs`) | |
| `/track` | `Track.tsx` (lazy) | `/api/track` | Tracking ID + email verification, then status, milestones, countdown and updates. Token kept in sessionStorage `sxd_track_token_<code>`. |
| `/privacy` | `Privacy` in `App.tsx` | static | |
| `/spideyy` | `Admin.tsx` (lazy) | `/api/admin` | Private dashboard, separate chrome (`tt-ws`), no public nav or footer. |
| `/admin` | redirect → `/spideyy` | | |
| `*` | `NotFound` | | Client-side 404. Vercel serves `index.html` with HTTP 200 for unknown paths, so it is a soft 404. |

**Global components:**
- `SiteNav` (liquid-glass navbar) and the mobile menu.
- `Brand` logo and `Footer`.
- `ContactStrip` on every page except `/contact`.
- `Assistant` (Spideyy chat bubble): appears 1.4 s after the intro, hidden on `/spideyy`.
- `ChatProvider` (`chat-context.tsx`).
- `PageTransition`, `ScrollProgress`, `FloatingSymbols`, `Starfield` (three.js, lazy) and `installWaterRipple()` (cursor ripple).
- `useScrollReveal` and Lenis smooth scroll.
- `document.title` is set per route from `site.seoTitle`.

**Visual/animation modules:**
- `HeroFrame.tsx` + `hero-frame.css`: Fuji hero, day and night images in `public/brand/hero-mountain*.webp`.
- `ToolsJourney.tsx` + `glassLens.ts` + `tools-journey.css`: a pinned GSAP scene with step snapping. A WebGL2 lens refracts the app-tile atlas, with context-loss handling.
- `Scenes.tsx`: ProjectQueue, LayerStack, TeamAtom, BookingWave.
- `ShowcaseFX.tsx`, `FX3D.tsx`, `Decorations.tsx`, `Starfield.tsx`, `FloatingSymbols.tsx`, `TOutline.tsx`, `Motion.tsx`, `PageTransition.tsx`, `waterRipple.ts`, `starIcons.ts`, `AppIcons.tsx`.
- CSS: 15 files (`style`, `editorial`, `theme`, `showcase`, `space`, `scenes`, `upgrades`, `brand`, `intro`, `booking`, `hero-frame`, `tools-journey`, `water-ripple`, `site-nav`, plus the component CSS).

**Theme modes:** `validateSite` requires `defaultTheme ∈ {silver, gold, dark}` and the seed sets `"silver"`. **No public theme switcher exists in the source.** `defaultTheme` is not read by any component. The live look is the single dusk theme. The brief's "three theme modes" and "parchment/editorial aesthetic" do **not** match `88de2e1` (see §9).

### B. Public API (`server/handler.mjs`)

| Endpoint | Method | Purpose | Guards |
|---|---|---|---|
| `/api/site` | GET | Site content (published, non-retired projects) + `backendReady` | none (public) |
| `/api/enquiry` | POST | Save enquiry, issue tracking code `TT-NNN`, email owner + customer | Origin allow-list; field whitelist with length limits (`enquiry()`); honeypot `website`; consent; per-IP 5/h + global 100/h (`studio_limit` RPC, salted SHA-256 key); idempotency key in `data->>idempotency_key` |
| `/api/track` | POST `action=verify` | Tracking code + email → 1 h token (`studio_tracking_verifications`) | Origin; per-IP 30/h |
| `/api/track` | POST `action=status` | Sanitised project status, milestones, IST countdown, updates | token (**see defect D1**) |
| `/api/chat` | GET | AI status (provider, model, in-memory counters) | none |
| `/api/chat` | POST | Spideyy answer: OpenAI first, then a rule-based fallback (English + Telugu-English) | question ≤ 1000 chars; per-IP 30/h (**errors swallowed, D3**); in-memory daily cap `aiDailyLimit` (default 100) |
| `/api/admin` = `/api/spideyy` | GET/POST | Owner dashboard (see C) | see §4 |

Every POST requires an allowed `Origin` (`isAllowedOrigin`). Every response is `application/json` with `Cache-Control: no-store`.

### C. `/spideyy` owner dashboard (`Admin.tsx` 3,657 lines + `AdminExtras.tsx` 677 lines)

**Navigation groups (`NAV_GROUPS`).** Items marked † are Super Admin only.

- **Work:**
  - Overview
  - Enquiries
  - Client Projects (`Active Projects`)
  - Portfolio (`Projects`)
  - Analytics
- **Website:**
  - Site Content†
  - Services†
  - Enquiry Form†
  - Media
  - SEO†
- **System:**
  - Emails†
  - Spideyy AI†
  - Security†
  - Settings

**Server actions (`body.action`):**

| Action | What it does | Super only |
|---|---|---|
| `lockout-status` | public lockout counters + whether codes are configured | – |
| `login-code` | primary access-code login (see §4) | – |
| `login-password` | Supabase email/password login, **server only: no UI calls it** | – |
| `status`, `setup-code`/`setup-pin`, `unlock` | legacy owner-code setup/unlock (needs owner JWT) | setup: yes |
| `logout` | deletes **all** `studio_sessions` for the owner UID, clears cookie | – |
| GET (no action) | loads everything: `me`, site, 500 enquiries, 50 audit rows, 100 media, projects, 200 emails, AI and email config (no secrets) | – |
| `save` | publish whole site JSON (`validateSite`, ≤150 KB) to `studio_content` | – |
| `enquiry` | status (`new`/`in-progress`/`closed`) + private notes (≤5000) | – |
| `enquiry-read`, `mark-all-read` | read flags | – |
| `delete-enquiry` | delete | yes |
| `create-project` | client project from an enquiry; links enquiry, optional "accepted" email | – |
| `update-project` | status, progress, milestones, dates, prices, notes; optional progress/completed/status email | – |
| `project-updates` | editable history of client-visible updates (`updates` jsonb) | – |
| `send-mail` | branded custom email to a client (logged with admin name) | – |
| `delete-project` | delete | yes |
| `retry-email`, `test-email`, `verify-smtp` | email outbox tools | yes |
| `test-ai` | OpenAI connectivity test | yes |
| `save-form-options` | merges `formOptions` into site JSON | – |
| `upload` | base64 image ≤ ~3 MB; magic-byte check PNG/JPEG/WebP; random 24-hex name; to `studio-media` | – |
| `delete-media` | strict name regex `^[a-f0-9]{24}\.(png|jpg|webp)$` | yes |

**Client-side dashboard features:**
- Enquiry search across code, name, email, company, phone, WhatsApp, description and notes.
- Filters for status, unread and service, with newest/oldest sort.
- Copy tracking ID.
- **CSV export** of filtered enquiries, built in the browser as a `Blob`.
- Notification bell with an unread count.
- Sound and desktop-notification preferences in `localStorage`.
- Browser Notification API.
- Supabase **Realtime** on `studio_enquiries` triggers a silent reload.
- Project modal with milestones.
- Compose mail.
- Prototype shelf.
- Analytics computed from enquiry data. The Vercel telemetry is only a placeholder that tells you to set `VERCEL_PROJECT_ID` / `VERCEL_AUTH_TOKEN`; nothing reads them.
- Media grid.
- Security tab (set up owner code).
- Mobile nav drawer.

**Roles:**
- `ADMIN_PROFILES`: sanju = superadmin; maddy and jose = admin.
- The legacy owner code is treated as superadmin.
- The role is stored in `studio_sessions.admin_id`. It is enforced server-side for `SUPER_ONLY` actions and client-side for tab visibility.
- **`save` and `save-form-options` are not in `SUPER_ONLY`.** An Admin (non-super) can publish site content through the API even though the tabs are hidden. This is defect D6.

### D. Database (live project `lyvackrqpqpydlsztjcx` "Trinity-tech", ap-southeast-1, Postgres 17)

The live migration history matches the 8 repo migrations.

| Table | Rows (live) | Purpose | Client grants / RLS policy |
|---|---|---|---|
| `studio_content` (id text PK, data jsonb) | **0** | Site JSON, `id='site'` | authenticated: `owner_content` (owner_unlocked) |
| `studio_enquiries` (uuid PK, data jsonb, status, notes, read, email_status, tracking_code UNIQUE, phone, whatsapp, preferred_contact, city, country, website_url, is_individual, project_id) | **0** | Enquiries | authenticated: `owner_enquiries`; Realtime publication |
| `studio_projects` (FK `enquiry_id → studio_enquiries.id ON DELETE SET NULL`, tracking_code UNIQUE, milestones jsonb, updates jsonb, …) | 1 | Client projects | authenticated: `owner_projects`; Realtime |
| `studio_emails` | 2 | Email outbox/audit | authenticated SELECT: `owner_emails` |
| `studio_audit` (identity PK, action) | 45 | Activity log | authenticated SELECT: `owner_activity` |
| `studio_sessions` (hash PK, owner_id, auth_session, expires_at, admin_id) | 16 | Unlock sessions (SHA-256 of cookie) | service_role only |
| `studio_owner_config` (owner_id PK CHECK = owner UID, pin_verifier) | **0** | Legacy owner code verifier | service_role only (insert/select) |
| `studio_lockouts` (scope PK, failed_attempts, locked_until) | 1 | Login lockouts | service_role only |
| `studio_limits` (key PK, hits, expires_at) | 10 | Rate-limit buckets | service_role only |
| `studio_tracking_verifications` (token UNIQUE, expires_at) | 1 | /track tokens | service_role only |

**Relationships:**
- `studio_projects.enquiry_id → studio_enquiries.id`.
- `studio_enquiries.project_id` is a plain uuid with **no FK**.
- Everything else is keyed by `tracking_code` text, not by FK.

**Functions:**
- `public.studio_limit(key, max, seconds)`: atomic upsert counter, `service_role` only.
- `public.studio_generate_tracking_code()`: `TT-` + sequence `studio_enquiry_seq`, SECURITY DEFINER, `service_role` only.
- `studio_private.owner_unlocked()`: SECURITY DEFINER. It requires all three of:
  - `auth.uid()` equals the hard-coded owner UID (confirmed to exist in `auth.users`, the only user);
  - a non-expired `studio_sessions` row whose `auth_session` equals the JWT `session_id`;
  - that session still existing in `auth.sessions`.

**Live advisors:**
- INFO: 5 service-only tables have RLS on with no policies. This is intended.
- WARN: Auth "leaked password protection" is disabled.

### E. Edge Functions

`supabase/functions/studio/index.ts` is a `Deno.serve` adapter. It:
- copies the `x-owner-authorization` header into `authorization`;
- caps the body at 4.4 MB;
- forces `VERCEL=1`, which makes the cookie `Secure`;
- derives `RATE_LIMIT_SALT` from the service key if it is unset;
- calls `handler.mjs`.

`deno.json` maps only `@supabase/supabase-js`. It **does not map `nodemailer`**, which `handler.mjs` imports, so a deploy would need a `npm:nodemailer` import map entry. This has not been verified.

**Status: not deployed** on the live project. The app calls it only through the optional `STUDIO_EDGE_URL` proxy in `api/[...path].mjs` and the build-time content fetch in `scripts/seo.mjs`.

### F. Media storage

- Bucket `studio-media`: **public read**, 3 MB limit, PNG/JPEG/WebP. Live object count is **0**.
- Writes go through the owner JWT, so Storage RLS (`owner_media`) applies.
- Public URLs have the form `${SUPABASE_URL}/storage/v1/object/public/studio-media/<name>`.
- Static brand and portfolio images are bundled in `public/`:
  - `public/media`: 27 files (project screenshots in PNG + WebP, favicons, logo);
  - `public/brand`: 27 files (hero mountains, types, scenes, emblem, `og.png`);
  - `public/assets`: 2 files.
  - Total about 2 MB.

### G. Third-party integrations

| Service | Use | Where |
|---|---|---|
| Supabase | DB, Auth (owner only), Storage, Realtime | server + admin browser |
| Gmail SMTP | All transactional mail (enquiry owner alert, customer confirmation, project accepted/progress/completed/status, custom mail, test) | `server/email.mjs` via nodemailer, port 465 |
| Resend | Fallback when SMTP is not configured | `server/email.mjs` |
| OpenAI | Spideyy AI chat + test | `handler.mjs` |
| Google Fonts | Six families from the CDN | `index.html` |
| WhatsApp (`wa.me`) | Deep links from the booking flow, Track and the contact strip (number in `content.ts`) | client |
| Vercel-hosted prototypes | 15 demo URLs (`trinity-*-demo.vercel.app`) linked from Work and the AI prompt | content |

No analytics, tag manager or payment provider is integrated.

### H. Environment variable names (names only)

| Server | Client (build-time, public) | Vercel/runtime-specific | Test/dev only |
|---|---|---|---|
| `SUPABASE_URL`<br>`SUPABASE_SERVICE_ROLE_KEY`<br>`SUPABASE_ANON_KEY`<br>`SUPABASE_SECRET_KEYS` (Edge)<br>`ADMIN_PIN_VERIFIERS`<br>`ADMIN_PIN_VERIFIER`<br>`RATE_LIMIT_SALT`<br>`SITE_URL`<br>`OPENAI_API_KEY`<br>`OPENAI_MODEL`<br>`SMTP_HOST`<br>`SMTP_PORT`<br>`SMTP_SECURE`<br>`SMTP_USER`<br>`SMTP_PASS`<br>`SMTP_FROM_EMAIL`<br>`OWNER_NOTIFICATION_EMAIL`<br>`RESEND_API_KEY`<br>`RESEND_FROM_EMAIL` | `VITE_SUPABASE_URL`<br>`VITE_SUPABASE_PUBLISHABLE_KEY` | `VERCEL`<br>`VERCEL_URL`<br>`VERCEL_ENV`<br>`VERCEL_PROJECT_PRODUCTION_URL`<br>`STUDIO_EDGE_URL`<br>`STUDIO_EDGE_ANON_KEY`<br>`USE_LOCAL_HANDLER`<br>`VERCEL_PROJECT_ID` (placeholder text only)<br>`VERCEL_AUTH_TOKEN` (placeholder text only) | `OPENAI_FETCH`<br>`DEV` |

`SUPABASE_ANON_KEY` is read by the handler but missing from `.env.example`. When it is unset, the owner client uses the service-role key as `apikey` with the owner JWT as `Authorization`. RLS still applies, because PostgREST uses the JWT role.

### I. Deployment-specific (exists only because of Vercel)

1. `vercel.json`:
   - route rewrites to the per-route pre-rendered `index.html`, with an SPA fallback;
   - security headers: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`;
   - `X-Robots-Tag: noindex` on `/spideyy`, `/admin` and `/api`.
2. `api/[...path].mjs`: the catch-all serverless function and the Edge proxy switch.
3. `env().VERCEL` decides whether the session cookie gets `Secure`. Off-Vercel, **the cookie is not Secure** unless that variable is set.
4. `isAllowedOrigin`: allows `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL` and four `*.vercel.app` preview regexes. Hard-coded production origins are `trinity-tech.in` and `www.trinity-tech.in`, plus `sanju-x-dev.vercel.app`.
5. `scripts/seo.mjs`:
   - writes a pre-rendered HTML per route (title, description, canonical, OG/Twitter, JSON-LD), plus `robots.txt` and `sitemap.xml`;
   - uses `VERCEL_ENV=preview` to emit noindex;
   - falls back to the origin `sanju-x-dev.vercel.app`.
6. AI usage counters live **in memory** (`aiStats`), so they are per serverless instance and reset on a cold start.
7. The Vite dev server mounts the handler as middleware at `/api` (`vite.config.js`).

## 4. Security architecture (as implemented)

### 4.1 Owner sign-in at `/spideyy`

The UI has one step: **Private Access Code** (`stage` starts at `"code"`). The `"setup"` stage is reachable only from the Security tab.

On `POST /api/admin {action:"login-code", code}`:

1. **Origin allow-list** (all POSTs).
2. **Per-IP lockout** `code:ip:<sha256(ip)>`: 10 failures cause a 15-minute lock.
3. **Global code lockout** `code:owner`: **3 failures cause a 3-minute lock.** The scope is shared by all admins.
4. The code is checked against `ADMIN_PIN_VERIFIERS` (JSON `{sanju, maddy, jose}` → `salt:hash`). If none match, it is checked against the legacy owner verifier (`ADMIN_PIN_VERIFIER` env var or `studio_owner_config.pin_verifier`).
   - Verification is **scrypt** (Node `scryptSync(code, salt, 64)` with defaults N=16384, r=8, p=1).
   - The salt is a 48-character hex string used verbatim as UTF-8 bytes.
   - The hash is 128 hex characters, compared with `timingSafeEqual`.
   - Named-admin PINs are **4–12 digits** (`scripts/admin-pins.mjs`).
5. On success:
   - Lockouts are cleared.
   - The server **mints a real Supabase session for the owner UID**: service-role `auth.admin.generateLink({type:"magiclink"})`, then `verifyOtp({token_hash})` on a throwaway client.
   - It inserts `studio_sessions{hash: sha256(random32), owner_id, auth_session: JWT.session_id, admin_id, expires_at: +30 min}`.
6. The response sets the cookie `studio_unlock=<token>; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800` (`Secure` only when `VERCEL` is set). The JSON returns `sessionToken` (access JWT) and `sessionRefresh`. The browser calls `supabase.auth.setSession()` with these.
7. Every later admin request carries `Authorization: Bearer <owner JWT>` **and** the cookie. The server then:
   - checks `auth.getUser(jwt)` and that the user is the owner UID;
   - looks up the cookie hash in `studio_sessions` for that UID and that JWT `session_id`, not expired;
   - checks the role;
   - runs queries **as the owner JWT**, so `owner_unlocked()` RLS enforces the same conditions a second time in the database.

**Secondary "Supabase owner authentication":**
- `login-password` exists server-side, with its own independent lockouts `password:owner` (3 failures → 3 min) and `password:ip:*` (10 failures → 15 min).
- **No UI calls it at `88de2e1`.**
- The brief's "two-factor" description is therefore half true. The second factor is implicit: the server mints a Supabase session only after the code is accepted, and RLS requires both the JWT and a live unlock row.

**Logout:**
- `logout` deletes every session row for the owner UID. That signs out all three admins.
- `supabase.auth.signOut` then runs, with scope `global` or `local`.

### 4.2 Public endpoint protections

The public endpoints rely on the following:
- the origin allow-list;
- strict field whitelists with length limits;
- the honeypot field;
- the consent flag;
- salted-IP rate limits stored in Postgres;
- idempotency keys;
- JSON-only responses with `no-store`;
- no raw database errors returned to clients (logged server-side only);
- an OpenAI key that is redacted out of error messages.

### 4.3 Defects found during the audit (pre-existing; do **not** port them)

| ID | Severity | Location | Finding |
|---|---|---|---|
| D1 | **High** | `handler.mjs` `/api/track` `status` | If the token is not found, `tokenValid` stays false, but the guard is `!tokenValid && token.length < 16`. **Any 16+ character token passes**, so anyone who knows or guesses a sequential `TT-NNN` code can read that project's status, dates, updates and live URL without email verification. |
| D2 | High | `/api/enquiry` insert | The primary `insert()` result's `error` is never checked (supabase-js does not throw), so the fallback never runs. A failed insert still returns `201 {saved:true}`. **Enquiries can be silently lost.** The live `studio_enquiries` table has 0 rows, which needs explaining (see §6, Q2). |
| D3 | Medium | `/api/chat` | `try { await rate(...) } catch {}` swallows the 429, so the per-IP chat limit is not enforced. Only the in-memory daily cap applies, and it resets per instance. |
| D4 | Medium | `security.mjs` lockouts | `getLockoutStatus` and `recordFailedAttempt` **fail open** on DB errors (return "not locked"). |
| D5 | Medium | `code:owner` scope | One shared 3-strike lock for all admins: anyone can lock every admin out for 3 minutes, repeatedly. The per-IP lock (10 failures) limits a single source only. |
| D6 | Medium | `SUPER_ONLY` | `save` and `save-form-options` are not super-only, though the Site Content, Services, Enquiry Form and SEO tabs are hidden for Admins. This is enforced only in the UI. |
| D7 | Low | session cookie | `Secure` depends on the `VERCEL` variable, not on HTTPS. |
| D8 | Low | `logout` | Signs out every admin, not just the caller. |
| D9 | Low | `retry-email` | Uses `emailRecord.html`, which is not a column, so retries send a placeholder `<p>subject</p>`. |
| D10 | Low | Auth | Leaked-password protection is disabled (Supabase advisor). |
| D11 | Info | `owner()` | Decodes `session_id` from the JWT payload without verifying it locally. It is acceptable only because `auth.getUser` validates the token first. |

## 5. Compatibility with GoDaddy Basic Managed WordPress

| # | Current dependency | Problem on PHP-only managed WP | Required equivalent |
|---|---|---|---|
| C1 | Node serverless `handler.mjs` | No Node runtime | Port every endpoint to PHP in the plugin (same paths and JSON contract), **or** deploy the `studio` Edge Function and have PHP proxy to it. See the architecture doc. |
| C2 | Node `scryptSync` verifiers (`ADMIN_PIN_VERIFIERS`) | PHP has no native scrypt. ext-sodium's scrypt API needs a 32-byte salt and opslimit/memlimit parameters, so it **cannot verify the existing `salt:hash` format** (48-byte hex salt, N/r/p params). | Either a vetted pure-PHP scrypt (`hash_pbkdf2` SHA-256 + Salsa20/8 ROMix) checked against Node test vectors, **or** re-enrol the codes in a new verifier format such as Argon2id. The user enters the codes; never in the repo. |
| C3 | nodemailer Gmail SMTP 465 | Managed WordPress hosts often restrict outbound SMTP. **Unverified for this plan.** | WordPress's bundled PHPMailer via `phpmailer_init` if port 465 is open; otherwise the Resend HTTPS API (already a fallback in the code) or a Supabase Edge Function mailer (Supabase blocks ports 25/587, allows 465). |
| C4 | Supabase magic-link session minting via supabase-js | No supabase-js in PHP | Direct GoTrue REST: `POST /auth/v1/admin/generate_link` (service key) → `POST /auth/v1/verify` (`token_hash`, `type=magiclink`) via `wp_remote_post`. |
| C5 | PostgREST/Storage via supabase-js | — | Thin PHP REST client (`wp_remote_request`) for `/rest/v1`, `/rest/v1/rpc/*` and `/storage/v1`, with service key or owner JWT. |
| C6 | Env vars | No env-var UI on Basic Managed WP | Constants in `wp-config.php` (not web-served, not in git), or a server-side option encrypted with `AUTH_KEY`. Never `wp_options` in plain text for secrets. |
| C7 | `vercel.json` rewrites | — | `add_rewrite_rule` for `/api/*`, `/spideyy`, `/work/{slug}`, `/track`, `/project`; `template_include` routing. |
| C8 | `vercel.json` headers | — | `send_headers` / `wp_headers` hook: the same four headers + `X-Robots-Tag` on private routes. |
| C9 | Build-time pre-render (`seo.mjs`) | — | Server-rendered PHP templates give real HTML; per-route meta from the plugin's SEO class; dynamic `sitemap.xml` / `robots.txt`; core `wp-sitemap.xml` disabled. |
| C10 | Vite/TS/React, GSAP, Lenis, three.js, WebGL2 lens | No build step on the host | Build locally or in CI into static ES modules under `theme/assets/js`; enqueue with `wp_enqueue_script_module` (WP ≥ 6.5) or as plain modules; ship the source alongside. |
| C11 | In-memory AI counters | PHP is per-request | `set_transient` / option counters. |
| C12 | Platform page cache on managed WP | `/api/*`, `/track`, `/spideyy` must never be cached; `Set-Cookie` responses must not be cached | `nocache_headers()`, `DONOTCACHEPAGE`, `Cache-Control: no-store, private`; confirm GoDaddy cache-bypass rules. |
| C13 | Client IP from `x-forwarded-for` | GoDaddy sits behind a CDN/proxy; the header may be spoofable | Use the platform's trusted client-IP header only (to be verified). Otherwise fall back to `REMOTE_ADDR` and rely on the global limits. |
| C14 | Request bodies up to 4.4 MB (base64 upload) | PHP `post_max_size` / `upload_max_filesize` limits | Verify the limits; switch upload to `multipart/form-data` with the same 3 MB cap and magic-byte checks. |
| C15 | Realtime (browser supabase-js) | Works unchanged from any host | Keep, if the owner JWT stays in the browser. Otherwise replace with polling. |
| C16 | Origin allow-list hard-codes `trinity-tech.in` and Vercel origins | The new host/domain will be rejected | Make the allowed origins a config constant (`home_url()` + staging host). |

## 6. Missing information (needed before implementation)

1. **Production domain.** The brief says `trinitytechin.com`. The code allows `trinity-tech.in`, `www.trinity-tech.in` and `sanju-x-dev.vercel.app`. Which is canonical, and what else is attached on Vercel?
2. **Which Supabase project serves production?** The README names `sdhhuqybwvrffvgzextd` and says `studio` is deployed. The accessible project is `lyvackrqpqpydlsztjcx`, which has no Edge Functions and 0 enquiries. Either production points elsewhere, or enquiries are being lost (D2) or were deleted.
3. **GoDaddy plan facts:**
   - PHP and WordPress versions;
   - memory, upload and `post_max_size` limits;
   - SFTP/SSH access;
   - whether a **staging site** is available;
   - outbound SMTP 465/587 allowed or not;
   - the custom plugin/theme upload policy;
   - page-cache bypass rules;
   - trusted client-IP header;
   - whether `ext-sodium` is enabled.
4. **Mail provider:** keep Gmail SMTP (needs an open port) or switch to Resend (needs an API key and a verified domain)?
5. **Admin codes:** keep the existing scrypt verifiers (pure-PHP scrypt) or re-enrol new codes (stronger format)?
6. **Dashboard rebuild strategy:** port the existing dashboard UI as a prebuilt JS bundle mounted in a plugin template, or a full PHP/vanilla-JS rewrite (see the architecture doc)?
7. **Theme modes / parchment:** confirm the reference is the single dusk theme at `88de2e1` and that no theme switcher is required.
8. **Spideyy AI:** keep OpenAI (key goes in `wp-config.php`)?
9. **Local WordPress environment:** which tool may be installed? Options: LocalWP, `@wordpress/env` (needs Docker), or XAMPP.
10. **Defects D1–D11:** fix them in the port (recommended), or reproduce exact behaviour?
11. Is `login-password` (secondary auth) still wanted? It has no UI.

## 7. Risk assessment

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Secrets leaking (public repo) | Med | Critical | `wp-config.php` constants only; `.gitignore` for any local config; secret scan before each commit; never print verifiers |
| Admin codes stop working after the move (C2) | High if unplanned | High | Decide Q5 first; cross-language test vectors generated locally from throwaway codes |
| Outbound SMTP blocked (C3) | Med | High (no enquiry mail) | Resend or Edge mailer fallback; email failure never blocks saving the enquiry |
| Managed page cache serves private/stale responses (C12) | Med | High | no-store headers + host cache exclusions + test with cookies |
| Visual drift from the React build (GSAP/WebGL timing) | Med | Med | Reuse the same TS scene modules compiled to vanilla JS; screenshot-diff against `88de2e1` on desktop, tablet and mobile |
| Dashboard rewrite regressions (4,300 lines) | High if rewritten | High | Keep the existing UI logic as a bundle; replace only the transport and auth |
| Tracking-code enumeration (D1) carried over | — | High | Fix in the port; tests |
| Rate limits ineffective behind a proxy (C13) | Med | Med | Trusted IP header + global buckets |
| PHP timeouts on slow OpenAI/SMTP calls | Med | Med | Timeouts of 15–18 s like today; async email via `wp_schedule_single_event`, accepting that WP-Cron is traffic-driven |
| Duplicate URLs / indexation of WP defaults | Med | Low-Med | Disable feeds, author/attachment pages, core sitemap and the `wp/v2/users` endpoint; canonical tags |
| Production disruption | Low | Critical | Separate WP environment; no DNS change; Vercel untouched until sign-off |

## 8. Proposed implementation architecture (summary)

See `MIGRATION-ARCHITECTURE.md` for detail.

- **Theme `trinity-tech`:**
  - PHP templates render the real HTML for every public route.
  - The design CSS is ported as-is.
  - The animations, WebGL lens, booking wizard, Track and Spideyy chat are **prebuilt JS modules** compiled from the existing TS and enqueued per page.
- **Plugin `trinity-tech-core`:**
  - a PHP port of `handler.mjs`, served at the same `/api/*` paths with the same JSON contract;
  - Supabase REST/Auth/Storage clients, the auth/session/lockout/rate-limit classes and the mailer;
  - the AI proxy, SEO and the `/spideyy` template.
- **Supabase stays the system of record.** There are no new tables and no WordPress copies of enquiries or projects.
- **No Node at runtime**, and no new paid service unless the mail decision (Q4) requires it.

## 9. README vs. reality

| README / brief says | Source / live system says |
|---|---|
| Supabase project `sdhhuqybwvrffvgzextd`, `studio` deployed | Accessible project `lyvackrqpqpydlsztjcx`, **no** Edge Functions deployed |
| Backend runs in Supabase Edge Functions | Production runs `server/handler.mjs` on Vercel Node; the Edge path is bypassed for every sensitive route |
| Secret code + secondary Supabase login | UI has the code step only; Supabase session is minted server-side; `login-password` is unused |
| Three theme modes, parchment aesthetic | One dusk theme; `defaultTheme` is validated but never rendered |
| Dashboard edits website content | Only `projects`, `introEnabled`, `assistantEnabled`, `seoTitle`, `email` and the AI knowledge reach the public site; headline, intro, about, services and FAQs edited in `/spideyy` **are not rendered** (public pages read the bundled `content.ts`), and `studio_content` is empty live, so `server/seed.json` is what serves |
| Production domain `trinitytechin.com` | Code allows `trinity-tech.in` |
