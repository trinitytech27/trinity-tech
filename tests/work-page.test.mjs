import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { typeFromParam } from "../src/booking.ts";
import seed from "../server/seed.json" with { type: "json" };

const expected = { "starx-live": "business", ticketx: "booking", "abps-books": "ecommerce", "starx-connect": "business" };
test("each published case study enquiry chooses a relevant booking type", () => {
  for (const p of seed.projects) {
    if (expected[p.slug]) assert.equal(typeFromParam(p.category)?.id, expected[p.slug], p.slug);
  }
});
test("Work-specific styles remain scoped and case preview starts in mobile mode on a phone", () => {
  const css = readFileSync(new URL("../src/pages/work-page.css", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.match(css, /\.case \.device-controls \.device-view-tabs \{ display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.tt-work-page \.tt-proto-actions \.tt-proto-btn \{ min-height: 44px;/);
  assert.match(app, /p.slug === "starx-connect" \|\| window.matchMedia\("\(max-width: 720px\)"\).matches/);
});
