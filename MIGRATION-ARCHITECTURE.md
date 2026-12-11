# Trinity Tech: Proposed WordPress Architecture (Phase 1 proposal)

- **Status:** proposal for approval. Nothing here is implemented yet.
- **Read with:** `MIGRATION-AUDIT.md` (facts, defect IDs D1–D11, compatibility IDs C1–C16).
- **Design reference:** commit `88de2e1` (dusk theme, Fuji hero, WebGL glass lens, GSAP pinned scenes).

## 1. Principles

1. **Supabase stays the system of record.** Every existing table, RLS policy, function, bucket and the owner UID is used unchanged. No WordPress copy of enquiries, projects or emails. No schema change is required for parity. Optional hardening migrations are listed separately in §9.
2. **PHP at runtime only.** Node is used locally or in CI to compile front-end assets. The compiled files ship inside the theme and plugin zips.
3. **Same contract.** The plugin serves the same paths (`/api/site`, `/api/enquiry`, `/api/track`, `/api/chat`, `/api/admin`, `/api/spideyy`) with the same request and response JSON. The existing front-end logic and the existing `tests/*.test.mjs` scenarios can then be reused as the parity spec.
4. **Security logic only in the plugin.** The theme holds presentation only. Secrets live in `wp-config.php` constants and never in the repo, the HTML or the JS.
5. **Fix, don't port, the audit defects D1–D9**, each with a regression test, unless the user asks for exact reproduction (audit Q10).

## 2. Components

```
wp-content/
├── themes/trinity-tech/            presentation only
└── plugins/trinity-tech-core/      business logic, integrations, auth, /spideyy
```

The two are independently versioned. The theme degrades gracefully if the plugin is inactive (static content, contact by email). The plugin has no theme dependency.

### 2.1 Theme `trinity-tech`

The brief's structure is adjusted to the real routes.

```
trinity-tech/
  style.css                 theme header only (design CSS lives in assets/)
  functions.php             loads inc/*
  header.php / footer.php   Brand, SiteNav (glass navbar + mobile drawer), Footer, ContactStrip
  front-page.php            intro overlay, HeroFrame, ToolsJourney, ProjectQueue, Statement,
                            LayerStack, TeamAtom, BookingWave, AI console
  404.php                   real HTTP 404 (today it is a soft 404)
  templates/
    work.php                /work           (projects from Supabase via plugin, prototypes)
    case-study.php          /work/{slug}    (published, non-retired only; else 404)
    services.php            /services
    about.php               /about
    project.php             /project        (booking wizard mount + <noscript> email fallback)
    contact.php             /contact
    track.php               /track
    privacy.php             /privacy
  parts/                    hero, tools-journey, scenes, device mock-up, contact strip, ...
  inc/
    theme-setup.php         supports, menus off, emoji/oEmbed/feeds/author pages off
    assets.php              per-template enqueue of CSS + JS modules, preloads, fonts
    content.php             static marketing copy ported from content.ts / booking.ts (PHP arrays)
    template-functions.php  escaping helpers, image srcset helpers
  assets/
    css/                    the 15 existing CSS files, concatenated and minified at build
    js/                     COMPILED modules (see 2.3)
    images/                 public/brand + public/media (WebP + PNG fallbacks)
    fonts/                  self-hosted woff2 (replaces Google Fonts CDN; brief: font loading)
  src/                      TS sources for assets/js (kept for maintainability, excluded from zip)
```

**Page routing:**
- The URLs are fixed, so they are mapped by rewrite rules plus `template_include`. No editors have to create WP Pages.
- WP Pages are therefore optional, used only if the user later wants to edit `/privacy` in wp-admin.
- This keeps URLs identical (`/work/starx-live` etc.) and avoids duplicate `/?page_id=` URLs.

**Content sources (decided by the current source of truth, audit §9):**

| Content | Today | WordPress |
|---|---|---|
| Projects (portfolio), introEnabled, assistantEnabled, seoTitle/seoDescription, email, AI knowledge, enquiry-form options | `studio_content` (empty live, so `server/seed.json`) | Read server-side by the plugin from Supabase, `seed.json` fallback, cached in a transient that is purged on `save` |
| Services/About/Team/FAQs/pillars/tech stack/prototypes, booking types and prices | Bundled `content.ts` / `booking.ts` | Theme `inc/content.php` (identical copy) |
| Images | `public/` | Theme `assets/images`; uploads stay in Supabase `studio-media` |

The brief suggests CPTs for Projects, Case Studies and Services. **These are not recommended for Projects/Case Studies**, because they would duplicate Supabase, which `/spideyy` already edits. A Services CPT is possible later. It is not needed for parity, since services are static copy today.

### 2.2 Plugin `trinity-tech-core`

```
trinity-tech-core/
  trinity-tech-core.php            bootstrap, PSR-4-style autoload, namespace TrinityTech\Core
  includes/
    Config.php                     reads wp-config constants; fails closed if missing
    Supabase/RestClient.php        /rest/v1, /rest/v1/rpc, /storage/v1 via wp_remote_request
    Supabase/AuthClient.php        getUser, admin/generate_link, verify (magic link), password grant
    Security/Origin.php            allow-list = home_url() + configured staging host (C16)
    Security/Scrypt.php            Node-compatible scrypt verify (or Argon2id, per decision Q5)
    Security/Lockouts.php          studio_lockouts, same scopes/thresholds, FAIL CLOSED (D4)
    Security/RateLimiter.php       studio_limit RPC, same salted keys and limits
    Security/Sessions.php          studio_sessions, studio_unlock cookie (HttpOnly, Secure, Strict)
    Security/ClientIp.php          trusted header only (C13)
    Api/Router.php                 /api/* rewrite → dispatch; JSON, no-store, size caps
    Api/SiteController.php         GET /api/site
    Api/EnquiryController.php      POST /api/enquiry (D2 fixed: checks insert errors)
    Api/TrackController.php        POST /api/track (D1 fixed: token must match + unexpired)
    Api/ChatController.php         GET/POST /api/chat (D3 fixed), OpenAI + PHP port of fallback
    Api/AdminController.php        every /api/admin action from audit §3C, SUPER_ONLY (+D6)
    Mail/Mailer.php                PHPMailer SMTP (phpmailer_init) or Resend HTTPS; outbox log
    Mail/Templates.php             PHP ports of the 7 HTML templates in server/email.mjs
    Seo.php                        titles, meta, canonical, OG/Twitter, JSON-LD, sitemap, robots
    Headers.php                    vercel.json headers + X-Robots-Tag on private routes
    Hardening.php                  disable xmlrpc, wp/v2/users, author archives, core sitemap
  templates/
    spideyy.php                    minimal shell for /spideyy (noindex, no theme chrome)
  assets/
    spideyy/                       COMPILED dashboard bundle (see 2.3)
  data/seed.json                   copy of server/seed.json (fallback content)
  tests/                           PHPUnit (unit) + parity tests (HTTP)
  uninstall.php                    removes only plugin options/transients; never Supabase data
```

**Why custom rewrites at `/api/*` instead of `/wp-json/`?**
- They keep the existing URLs and front-end code.
- They avoid exposing the routes in the public REST index.
- They let the plugin control cookies and headers exactly.

`/wp-json` is left for core, with the users endpoint disabled.

### 2.3 Front-end JavaScript (prebuilt, no Node on the host)

A small Vite build in the repo (`wordpress/build/`) compiles **the existing TypeScript modules** into ES modules:

| Bundle | Source reused | Loaded on |
|---|---|---|
| `core.js` | `scroll.ts` (Lenis + GSAP ticker), `Motion.tsx` reveal logic → vanilla, `waterRipple.ts`, page transition | all public pages |
| `home.js` | `ToolsJourney` + `glassLens.ts` (WebGL2), `HeroFrame`, `Scenes`, `ShowcaseFX`, intro | `/` |
| `starfield.js` | `Starfield.tsx` (three.js), lazy after interactive | where used today |
| `booking.js` | `Contact.tsx` + `booking.ts` wizard | `/project` |
| `track.js` | `Track.tsx` | `/track` |
| `assistant.js` | `Assistant.tsx` + `chat-context.tsx` + `spideyyLocal.ts` | public pages (deferred) |
| `spideyy/*.js` | `Admin.tsx` + `AdminExtras.tsx` | `/spideyy` only |

**The decision the user needs to make (Q6).** The interactive islands and the dashboard are React components today. There are two ways to ship them.

- **Option A (recommended for fidelity and lower risk).**
  - Keep the React components and compile them into self-contained bundles. Preact/compat is possible to cut size.
  - Mount them into server-rendered PHP markup.
  - Static sections (hero copy, about, services, case studies, footer) become real PHP/HTML, so SEO and first paint don't depend on JS.
  - Only the genuinely interactive parts stay JS: wizard, tracker, chat, dashboard, scenes.
  - This is **not** an iframe and not the whole SPA. WordPress owns routing, HTML, SEO, security and the API.
- **Option B: rewrite everything in vanilla JS.** This is smaller at runtime but means re-implementing about 6,000 lines of UI. It carries a high regression risk for the dashboard.

**Reduced motion:** the existing behaviour is preserved:
- the intro is skipped;
- Lenis is off;
- the WebGL lens has a static fallback when WebGL2 is unavailable or the context is lost.

## 3. Request flows

### 3.1 Public enquiry

```
/project (booking.js) ──POST /api/enquiry──▶ Router → Origin check → JSON size cap
   → enquiry() whitelist + honeypot + consent → RateLimiter (ip 5/h, global 100/h)
   → idempotency lookup → rpc studio_generate_tracking_code → insert (error = 503, D2)
   → Mailer: owner alert + customer confirmation (failure logged to studio_emails,
     never fails the request) → 201 {saved, trackingCode, emailStatus}
```

### 3.2 Owner sign-in (`/spideyy`)

The current behaviour is kept, as in audit §4.1.

```
POST /api/admin {action:"login-code"}
  Origin → Lockouts(code:ip:*, 10/15m) → Lockouts(code:owner, 3/3m)
  → verify against ADMIN_PIN_VERIFIERS / legacy verifier (Scrypt.php)
  → AuthClient: admin/generate_link(magiclink, owner email) → verify(token_hash)
  → Sessions: insert studio_sessions{sha256(token), owner_id, session_id, admin_id, +30m}
  → Set-Cookie studio_unlock (HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=1800)
  → {ok, sessionToken, sessionRefresh, admin}
Every later call: Bearer owner JWT + cookie → getUser == owner UID → session row
  (hash, owner, session_id, unexpired) → role check → PostgREST/Storage AS THE OWNER JWT
  so owner_unlocked() RLS re-checks in Postgres.
```

**CSRF:**
- State-changing calls need all of the following:
  - an allowed `Origin`;
  - the `SameSite=Strict` HttpOnly cookie;
  - the `Authorization: Bearer` header. A cross-site form can't set this header.
- Proposed addition: a double-submit `X-TT-CSRF` token issued at login. WordPress nonces don't apply, because admins are not WP users.
- **WordPress user accounts are not involved** in `/spideyy`. wp-admin remains a separate, host-level login.

**Optional hardening (needs approval).** Keep the owner JWT server-side only, stored encrypted in a transient keyed by the cookie, and replace browser Realtime with 15 s polling. This removes the JWT from browser JS (smaller XSS impact) at the cost of instant notifications.

### 3.3 Media

The dashboard sends `multipart/form-data` (C14). The plugin then:
1. checks the size (≤ 3 MB);
2. checks magic bytes for PNG/JPEG/WebP, ignoring the client MIME type;
3. generates a random 24-hex name;
4. uploads to Storage `studio-media` **with the owner JWT**, so Storage RLS applies.

Deletion uses the same strict name regex. Nothing is written to the WordPress uploads directory.

## 4. Configuration (`wp-config.php`, entered by the user, never committed)

```php
define( 'TT_SUPABASE_URL', '…' );
define( 'TT_SUPABASE_ANON_KEY', '…' );          // publishable; also passed to /spideyy JS
define( 'TT_SUPABASE_SERVICE_ROLE_KEY', '…' );  // server only
define( 'TT_ADMIN_PIN_VERIFIERS', '…' );        // JSON, salted verifiers only
define( 'TT_RATE_LIMIT_SALT', '…' );
define( 'TT_SITE_URL', 'https://…' );
define( 'TT_ALLOWED_ORIGINS', '' );             // extra, e.g. staging host
define( 'TT_OPENAI_API_KEY', '…' );  define( 'TT_OPENAI_MODEL', 'gpt-4o-mini' );
define( 'TT_SMTP_HOST', … ) … or define( 'TT_RESEND_API_KEY', '…' );
define( 'TT_OWNER_NOTIFICATION_EMAIL', '…' );
```

`Config.php` refuses to start privileged features if a required constant is missing. It returns 503 with the same friendly messages as today and never falls back to an insecure default. The service key is never sent to the browser; only the anon key and URL are localised to the `/spideyy` script.

## 5. SEO and URL preservation

- URLs stay identical:
  - `/`, `/work`, `/work/{slug}`, `/services`, `/about`, `/project`, `/contact`, `/track`, `/privacy`, `/spideyy`;
  - `/admin` → 301 to `/spideyy`;
  - unknown paths → real 404.
- Per-route titles, descriptions, canonical, OG/Twitter and JSON-LD come from the same data `seo.mjs` uses today: `ProfessionalService` on the home page and `CreativeWork` per case study.
- `robots.txt` and `sitemap.xml` keep today's content and disallow `/spideyy`, `/admin` and `/api/`.
- The core `wp-sitemap.xml` is disabled.
- `X-Robots-Tag: noindex, nofollow, noarchive` goes on `/spideyy`, `/admin` and `/api/*`. Staging gets site-wide noindex.
- The following are disabled or redirected to avoid duplicate pages:
  - feeds;
  - author, date and attachment archives;
  - `?p=` and `?page_id=`;
  - search results;
  - `xmlrpc.php`;
  - `wp/v2/users`.

## 6. GoDaddy constraints and how they are handled

| Constraint (must verify on the plan) | Handling |
|---|---|
| No Node, no shell build | Prebuilt assets in the zips |
| Managed page cache / CDN | `nocache_headers()` + `DONOTCACHEPAGE` on `/api/*`, `/track`, `/spideyy`; ask host to exclude these paths and any request with `studio_unlock` cookie |
| Outbound SMTP may be blocked | Mailer supports SMTP **or** Resend HTTPS; config chooses |
| WP-Cron is traffic-driven | Not required for parity (email is sent inline as today); optional retry queue uses `wp_schedule_single_event` |
| PHP timeouts | OpenAI 18 s and SMTP 15 s timeouts, as today |
| ext-sodium / memory for scrypt | Pure-PHP scrypt needs about 16 MB per verification (N=16384, r=8); check `memory_limit`; or re-enrol (Q5) |
| Plugin restrictions | Plugin has zero third-party PHP dependencies (uses WP HTTP API + bundled PHPMailer) |

## 7. Development and deployment workflow

1. **Branch `wordpress-migration`.** Docs now. Then `wordpress/theme/`, `wordpress/plugin/`, `wordpress/build/` in logical commits. `main` and Vercel are untouched.
2. **Local WordPress.** Use the tool approved in Q9. It runs against a **non-production Supabase target**: a Supabase branch or a new free project with the same migrations applied. This keeps tests from writing to the live DB or sending real emails. Mail in dev goes to a log sink or a sandbox inbox.
3. **Parity testing:**
   - Port the 7 existing `node --test` suites into HTTP-level tests that run against both the Vercel handler and the PHP plugin, and compare responses.
   - Add PHPUnit tests for Scrypt (Node test vectors), Lockouts, RateLimiter, Origin, Sessions and the D1–D9 fixes.
   - Run screenshot diffs against `88de2e1` at 1440, 1024, 768 and 390 px.
4. **GoDaddy staging site.** Use one if the plan includes it. Upload the zips there with a temporary domain, set noindex, and run the full TEST-PLAN.
5. **Cutover.** This happens only after written approval and is covered by the later `DNS-CUTOVER-GUIDE.md` and `ROLLBACK-GUIDE.md`. Vercel stays live and ready to roll back.

Later deliverables, unchanged from the brief:
- `WORDPRESS-SETUP.md`
- `SUPABASE-INTEGRATION.md`
- `SECURITY-REPORT.md`
- `TEST-PLAN.md`
- `TEST-REPORT.md`
- `DEPLOYMENT-GUIDE.md`
- `DNS-CUTOVER-GUIDE.md`
- `ROLLBACK-GUIDE.md`

## 8. Phase plan after approval

| Phase | Output |
|---|---|
| 2 | Scaffold theme + plugin, build pipeline, local WP running against a non-prod Supabase target |
| 3 | Public templates + CSS + scene bundles; screenshot parity |
| 4–5 | Plugin API port (site, enquiry, track, chat) + Supabase clients + mailer; parity tests |
| 6 | `/spideyy`: auth, sessions, lockouts, roles, all admin actions, dashboard bundle |
| 7 | Enquiry end-to-end on the dev backend |
| 8–9 | Performance, accessibility, SEO, redirects |
| 10 | GoDaddy compatibility verification on staging |
| 11 | TEST-PLAN / TEST-REPORT / SECURITY-REPORT |
| 12 | Deployment, cutover and rollback guides; packaged zips |

## 9. Optional database hardening (separate approval; not needed for parity)

These are proposed only; none would be applied without explicit approval.

- Give `studio_lockouts` an atomic RPC, like `studio_limit`, to remove the read-then-upsert race in `recordFailedAttempt`.
- Add a per-admin lockout scope alongside the shared one (D5). This is code-only, with no schema change.
- Add an FK on `studio_enquiries.project_id → studio_projects.id`.
- Enable Auth leaked-password protection (D10). This is a dashboard setting.
