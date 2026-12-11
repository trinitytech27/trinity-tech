# Security hardening — branch `security-hardening`

Local branch only. Nothing here is pushed, deployed, or applied to the live database.

## 1. The "Request origin is not allowed" booking error

**What the check does.** Every form submission (a POST to `/api/...`) is accepted only if the browser's
`Origin` matches an exact entry in `isAllowedOrigin` (`server/security.mjs`). There is no wildcard CORS.

**What we found.** The code's built-in list only had old domains (`trinity-tech.in`, `sanju-x-dev.vercel.app`).
The real site, `https://www.trinitytechin.com`, was only allowed through the Vercel setting `SITE_URL`
(or Vercel's automatic production URL).

**Production today (checked 12 Dec 2026, read-only preflight requests, nothing submitted):**

| Origin sent | Result |
| --- | --- |
| `https://www.trinitytechin.com` | allowed |
| `https://trinitytechin.com` (apex) | not allowed, but the apex 308-redirects to www, so visitors never post from it |
| `https://evil.example` | refused |

So production accepts the canonical domain right now. If the error was seen, the likely causes are:
- the page was opened on a domain that isn't on the list (an old or preview link);
- the Production `SITE_URL` was wrong when it happened and was fixed later;
- a stale page was still open from before.

**Fix in this branch.** The two canonical origins are added to the exact list, so a missing or wrong `SITE_URL`
can no longer break bookings. The match is still exact, so look-alikes such as
`www.trinitytechin.com.evil.test` stay refused (covered by a test). `VERCEL_BRANCH_URL` is also accepted,
so Preview branch links can test the form.

**Dashboard step (needed either way).** Vercel → project → Settings → Environment Variables → `SITE_URL`
(Production) should be exactly `https://www.trinitytechin.com`, with no trailing slash. It is also used in email links.

## 2. Confirmed gap fixed: project tracking could be opened without the email check

`/api/track` works in two steps: `verify` (tracking ID + email) issues a token, then `status` shows the project.
The old `status` step accepted **any token of 16+ characters** that wasn't in the database. Tracking IDs are
sequential (`TT-001`, `TT-002`, …), so anyone could read a client's project title, name-based title,
status and updates without knowing their email.

- **Fix:** `status` now accepts only a token that `verify` saved, that is unexpired, and that belongs to that
  tracking ID. `verify` now fails with an error instead of handing out a token it could not save.
- **Proof:** the new test `tests/hardening.test.mjs` returns 200 (leak) on the old code and 401 on the new code.
  The live database already has the `studio_tracking_verifications` table and rows, so real tracking keeps working.

## 3. Reviewed and left as is

| Area | Finding |
| --- | --- |
| Enquiry validation | Field length limits, email format, consent required, honeypot field `website`, duplicate-click idempotency key. OK. |
| Spam rate limits | 5 enquiries per IP per hour, 100 site-wide per hour, tracking 30 per IP per hour, through the `studio_limit` database function with a salted IP hash. OK. |
| Admin `/spideyy` | Supabase sign-in checked server-side against the fixed owner ID, plus the secret code (scrypt, timing-safe), with 3-try lockouts and an IP lockout. HttpOnly, SameSite=Strict, 30-minute cookies. OK. |
| Logs | Server logs print only database error codes and messages and AI quota errors. No keys, emails or bodies. OK. |
| Secrets | Browser code only uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (public by design). The service-role key, SMTP, Resend and OpenAI keys are only read in `server/` and `api/`. None appear in `dist/`. `.env.example` has no real values. OK. |
| Loose preview patterns | `trinity-tech(-…).vercel.app` and `sanju-x-dev(-…).vercel.app` also match other people's Vercel projects with those name prefixes. Low impact: those endpoints are public anyway, and admin cookies are SameSite=Strict on a different site. Not changed, because tightening needs your current Vercel team name. |
| SEO (not security) | The built pages still say `canonical`/`og:url` = `sanju-x-dev.vercel.app`. Worth fixing separately. |

## 4. Security headers

Production already sends: HSTS (2 years), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy`, `Permissions-Policy`.

This branch adds a **report-only** Content Security Policy (`vercel.json`). Report-only never blocks anything;
it only writes warnings in the browser console. On a Preview deployment:
1. Open the Preview link, open DevTools → Console.
2. Scroll the whole home page (Tools scene, glass lens, stacks), open Work, Services, Contact, `/project`, `/track`
   and `/spideyy`.
3. Look for messages starting with "[Report Only] Refused to …". If there are none, the policy can later be switched
   to enforcing by renaming the header to `Content-Security-Policy`. Do that in a separate change, after you approve it.

## 5. Tests

- `npm test`: 57 passed, 0 failed (55 existing + 2 new).
- `npm run build`: OK.
- Browser run on an **isolated copy** (port 3101). Its API pointed at a fake in-memory database on this computer,
  and every email and AI key was blank:
  - booking flow end to end: validation messages showed, the submission saved, tracking ID TT-900 was returned, no origin error;
  - tracking with the right email: the project opened;
  - tracking with made-up tokens: 401 both times.
  - No live data was touched and no email was sent.

## 6. Who controls what

| Service | Controls |
| --- | --- |
| **GoDaddy** | Only the domain registration and its DNS records (pointing `trinitytechin.com` / `www` at Vercel). It does not host this site. |
| **Vercel** | Builds and hosts the website and runs the `/api` server code. Holds the server secrets as Environment Variables (Production / Preview), the security headers from `vercel.json`, and the apex → www redirect. |
| **GitHub** | Stores the code. A push to `main` makes Vercel deploy to production; a push to any other branch makes a Preview. |
| **Supabase** | The database (enquiries, projects, tracking tokens, rate limits, lockouts), the owner's sign-in, file storage and the `studio` Edge Function. |

## 7. Next steps (each needs your OK)

1. Push this branch (not `main`) → Vercel builds a Preview.
2. On the Preview: check the CSP console messages (section 4) and track an existing ID with its email.
   - Booking on a Preview writes to the real database unless Preview has its own Supabase variables. So only submit
     with your approval, or after pointing Preview at a test project.
3. Merge to `main` → production deploy.

## 8. Rollback

- **Before merge:** nothing to undo. Delete the local branch with `git branch -D security-hardening`.
- **After merge:** in Vercel → Deployments, open the previous production deployment → "Promote to Production"
  (instant, no rebuild). Then in GitHub, revert the merge commit so `main` matches.
- **Database:** no database changes were made, so nothing needs undoing there.
