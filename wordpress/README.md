# Trinity Tech on WordPress

This folder holds the WordPress version of the site. The React/Vite app in the repo root is still the live site and is unchanged. Read `MIGRATION-AUDIT.md` and `MIGRATION-ARCHITECTURE.md` in the repo root first.

```
wordpress/
  theme/trinity-tech/          presentation (PHP templates + compiled CSS/JS)
  plugin/trinity-tech-core/    /api/*, Supabase, owner auth, /spideyy
  build/                       Vite build that compiles the existing src/ TS + CSS for the theme
  dist/                        packaged zips (generated, git-ignored)
```

## Build and package

You need Node 22 or newer, with the repo's normal dependencies installed (`npm ci` in the repo root).

```
npm run wp:build     # type-checks, compiles assets into the theme, copies images, exports content.json
npm run wp:package   # writes wordpress/dist/trinity-tech.zip and trinity-tech-core.zip
```

The generated folders are git-ignored:
- `theme/trinity-tech/assets/`
- `theme/trinity-tech/data/content.json`
- `dist/`

WordPress never runs Node. Upload the zips in wp-admin.

## Run it locally

```
npm run wp:build
npm run wp:playground   # WordPress Playground (official, no Docker) on http://127.0.0.1:9400
```

- The setup is in `playground/blueprint.json`. It mounts the theme and plugin live, so a PHP edit shows on the next reload. Re-run `wp:build` after changing CSS or TS.
- It runs on PHP 8.0, the lowest version the theme and plugin support, so anything newer is caught.
- The first visit to `/` answers 302: that is Playground setting its own cookie.
- No `TT_*` values are set, so `/api/site` serves the seed and the other endpoints answer 503. Never point a local site at the production Supabase project.
- The PHP log is at http://127.0.0.1:9400/wp-content/debug.log. On a real host, keep `WP_DEBUG_LOG` off: that file is publicly readable.

## Configuration

Secrets go in `wp-config.php` only, never in this repository: it is public. The constants are `TT_` plus one of the names in `plugin/trinity-tech-core/includes/Config.php` (`Config::KNOWN`):

- `TT_SUPABASE_URL`
- `TT_SUPABASE_ANON_KEY`
- `TT_SUPABASE_SERVICE_ROLE_KEY`
- `TT_ADMIN_PIN_VERIFIERS`
- `TT_RATE_LIMIT_SALT`
- `TT_SITE_URL`
- `TT_ALLOWED_ORIGINS`
- `TT_TRUSTED_IP_HEADER`
- the OpenAI settings
- the SMTP or Resend settings

The site owner enters these values directly; they are never sent through chat or commits. Development and staging must point at a **non-production** Supabase project.

## How the pages are built

- **PHP renders every page first.** The templates output the page's real copy from `data/content.json` and the site data. Crawlers and visitors without JavaScript get readable pages with one `<h1>`.
- **The `app` bundle then mounts the React components** (`wordpress/build/src/app.tsx`) into `data-island` slots, so the design and motion are the React site's own code.
  - One React root drives every island through portals, so they share site data, chat state and the router.
  - The site data is printed inline as `#tt-site`, with the same payload as `GET /api/site`.
  - With JS on, the page body stays hidden for up to 3 s while its island loads, instead of flashing the server copy.
- **Links to other pages do a normal page load**, so WordPress serves every URL. Links to a `#section` scroll.
- **Image paths** in the components (`/brand/...`, `/media/...`) are rebased onto the theme's `assets/images/` at build time. `src/` is unchanged apart from two added `export` keywords in `App.tsx`.

## Status

| Area | State |
|---|---|
| URL map: `/`, `/work`, `/work/{slug}`, `/services`, `/about`, `/project`, `/contact`, `/track`, `/privacy`, real 404 | routed (`theme/inc/routes.php`) |
| `/spideyy`, `/admin` → 301 `/spideyy` | routed; noindex, uncached shell (`plugin/includes/Spideyy.php`) |
| `/api/site` | working, from the bundled seed (the live `studio_content` table is empty, so this is what production serves too) |
| `/api/enquiry`, `/api/track`, `/api/chat`, `/api/admin`, `/api/spideyy` | routed and origin-checked; answer 503 until ported (phases 4–6) |
| Security headers, X-Robots-Tag, no-cache on private routes, WP hardening | in place |
| Header, footer, privacy, 404 | PHP markup |
| Page bodies (home scenes, work, case studies, services, about, contact, booking wizard, tracker), liquid-glass menu, section label, contact strip, intro, starfield, page transition, assistant | the existing React components, mounted as islands by the `app` bundle over PHP-rendered copy |
| Design CSS, Lenis/GSAP smooth scroll, scroll reveal, water ripple | compiled into the `core` bundle |

**Tested in WordPress Playground** (WordPress latest, PHP 8.0): routes and status codes, headers, origin checks, /api/site byte-identical to the Node handler, no PHP notices. Compared with the React site at 1280 px, every route has the same page height and the same element tree (home: all 10 sections at the same offsets); phone layouts match too.
