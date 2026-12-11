// Security hardening checks: tracking tokens and the canonical origin.
// Runs against a tiny in-memory stand-in for Supabase's REST API, so no real
// database, keys or emails are involved.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import handler, { configureEnvironment } from "../server/handler.mjs";
import { isAllowedOrigin } from "../server/security.mjs";

const ORIGIN = "http://localhost:3100";
const tokens = [];
let failInserts = false;
const project = {
  id: "p1",
  tracking_code: "TT-001",
  client_email: "client@example.com",
  title: "Test Project",
  status: "planning",
  progress_pct: 20,
};

function startFakeSupabase() {
  const server = http.createServer(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    const url = new URL(req.url, "http://x");
    const table = url.pathname.replace("/rest/v1/", "");
    const eq = (k) => (url.searchParams.get(k) || "").replace(/^eq\./, "");
    const wantsObject = String(req.headers.accept || "").includes("vnd.pgrst.object");
    const reply = (code, body) => {
      res.writeHead(code, { "content-type": "application/json" });
      res.end(body === undefined ? "" : JSON.stringify(body));
    };
    const rows = (list) => {
      if (!wantsObject) return reply(200, list);
      if (list.length === 1) return reply(200, list[0]);
      return reply(406, { code: "PGRST116", details: "0 rows", message: "no rows" });
    };

    if (table === "rpc/studio_limit") return reply(200, true);
    if (table === "studio_tracking_verifications" && req.method === "POST") {
      if (failInserts) return reply(500, { code: "XX000", message: "insert failed" });
      const body = JSON.parse(raw);
      for (const r of Array.isArray(body) ? body : [body]) tokens.push(r);
      return reply(201);
    }
    if (table === "studio_tracking_verifications")
      return rows(tokens.filter((t) => t.tracking_code === eq("tracking_code") && t.token === eq("token")));
    if (table === "studio_projects")
      return rows(eq("tracking_code") === project.tracking_code ? [project] : []);
    return rows([]);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

async function track(body) {
  let status = 0;
  let out = "";
  await handler(
    { method: "POST", url: "/api/track", headers: { origin: ORIGIN, "x-forwarded-for": "203.0.113.9" }, body },
    {
      setHeader() {},
      set statusCode(c) { status = c; },
      get statusCode() { return status; },
      end(s) { out = s || ""; },
    },
  );
  return { status, body: out ? JSON.parse(out) : {} };
}

test("tracking: only a saved, unexpired token opens a project", async (t) => {
  const server = await startFakeSupabase();
  t.after(() => server.close());
  configureEnvironment({
    SUPABASE_URL: "http://127.0.0.1:" + server.address().port,
    SUPABASE_SERVICE_ROLE_KEY: "test-only-key",
    RATE_LIMIT_SALT: "test-only-salt",
  });

  // a made-up token used to pass if it was 16+ characters long
  const guessed = await track({ action: "status", trackingCode: "TT-001", token: "a".repeat(48) });
  assert.equal(guessed.status, 401);
  assert.equal(guessed.body.project, undefined);
  assert.equal((await track({ action: "status", trackingCode: "TT-001", token: "x".repeat(20) })).status, 401);

  const wrongEmail = await track({ action: "verify", trackingCode: "TT-001", email: "someone@example.com" });
  assert.equal(wrongEmail.status, 404);

  const verified = await track({ action: "verify", trackingCode: "TT-001", email: "client@example.com" });
  assert.equal(verified.status, 200);
  assert.match(verified.body.token, /^[a-f0-9]{48}$/);

  const ok = await track({ action: "status", trackingCode: "TT-001", token: verified.body.token });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.project.title, "Test Project");

  // the real token does not open a different tracking code
  assert.equal((await track({ action: "status", trackingCode: "TT-002", token: verified.body.token })).status, 401);

  // an expired token is refused
  tokens.push({ tracking_code: "TT-001", email: "client@example.com", token: "b".repeat(48), expires_at: new Date(Date.now() - 1000).toISOString() });
  assert.equal((await track({ action: "status", trackingCode: "TT-001", token: "b".repeat(48) })).status, 401);

  // if the token cannot be saved, verify fails instead of handing out a dead token
  failInserts = true;
  const unsaved = await track({ action: "verify", trackingCode: "TT-001", email: "client@example.com" });
  failInserts = false;
  assert.equal(unsaved.status, 503);
  assert.equal(unsaved.body.token, undefined);
});

test("origins: canonical domain allowed exactly, look-alikes refused", () => {
  const none = {};
  assert.equal(isAllowedOrigin("https://www.trinitytechin.com", none), true);
  assert.equal(isAllowedOrigin("https://trinitytechin.com", none), true);
  assert.equal(isAllowedOrigin("https://www.trinitytechin.com.evil.test", none), false);
  assert.equal(isAllowedOrigin("https://evil-trinitytechin.com", none), false);
  assert.equal(isAllowedOrigin("http://www.trinitytechin.com", none), false);
  assert.equal(isAllowedOrigin("https://trinity-tech-git-fix-team.vercel.app", { VERCEL_BRANCH_URL: "trinity-tech-git-fix-team.vercel.app" }), true);
});
