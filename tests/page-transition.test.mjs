import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
test("page shift has one coherent slower optical pass and matching fallback", () => {
  const css = source("src/components/site-nav.css");
  const transition = source("src/PageTransition.tsx");
  const camera = css.match(/animation:tt-camera-out (\d+)ms/);
  const sweep = css.match(/animation:tt-cinematic-sweep (\d+)ms/);
  const fallback = transition.match(/duration:(\d+),easing:/);
  assert.ok(camera && sweep && fallback);
  assert.equal(camera[1], "1050");
  assert.equal(sweep[1], camera[1]);
  assert.equal(fallback[1], camera[1]);
  assert.match(transition, /if\(prefersReducedMotion\(\)\)\{swap\?\.\(\);return\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\s*html.tt-cinematic-route::view-transition-old\(root\),\s*html.tt-cinematic-route::view-transition-new\(root\) \{animation:none;mask:none;transform:none;/);
});