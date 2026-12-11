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

## Status (phase 2 scaffold)

| Area | State |
|---|---|
| URL map: `/`, `/work`, `/work/{slug}`, `/services`, `/about`, `/project`, `/contact`, `/track`, `/privacy`, real 404 | routed (`theme/inc/routes.php`) |
| `/spideyy`, `/admin` → 301 `/spideyy` | routed; noindex, uncached shell (`plugin/includes/Spideyy.php`) |
| `/api/site` | working, from the bundled seed (the live `studio_content` table is empty, so this is what production serves too) |
| `/api/enquiry`, `/api/track`, `/api/chat`, `/api/admin`, `/api/spideyy` | routed and origin-checked; answer 503 until ported (phases 4–6) |
| Security headers, X-Robots-Tag, no-cache on private routes, WP hardening | in place |
| Header, footer, contact strip, case study, work list, privacy, 404 | ported markup |
| Home scenes, services, about, contact, booking wizard, tracker, assistant, liquid nav | phase 3 |
| Design CSS, Lenis/GSAP smooth scroll, scroll reveal, water ripple | compiled into the `core` bundle |

**Not tested yet in WordPress.** No PHP or WordPress runtime has been set up on the development machine yet.
