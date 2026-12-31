import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withNewDomains } from "../server/handler.mjs";
import seed from "../server/seed.json" with { type: "json" };
const source = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("TicketX public fallback points to the corrected deployment", () => {
  assert.equal(seed.projects.find(p => p.slug === "ticketx").url, "https://ticket-x-spideyy.vercel.app/");
  assert.match(source("src/content.ts"), /https:\/\/ticket-x-spideyy\.vercel\.app\//);
});
test("stale saved TicketX URL corrected without touching unrelated projects or edits", () => {
  const old = { slug: "ticketx", url: "https://ticket-x-theta.vercel.app/", name: "Custom name" };
  const other = { slug: "other", url: old.url };
  const saved = { ...seed, projects: [old, other] };
  const updated = withNewDomains(saved);
  assert.equal(updated.projects[0].url, "https://ticket-x-spideyy.vercel.app/");
  assert.equal(updated.projects[0].name, old.name);
  assert.deepEqual(updated.projects[1], other);
  assert.equal(old.url, "https://ticket-x-theta.vercel.app/");
  const custom = { ...old, url: "https://custom.example/" };
  assert.equal(withNewDomains({ ...seed, projects: [custom] }).projects[0].url, custom.url);
});
test("Home keeps its top-three and Work displays the full published collection", () => {
  assert.match(source("src/Home.tsx"), /<ProjectQueue items={p.slice\(0, 3\)}/);
  assert.match(source("src/pages/WorkPage.tsx"), /<ProjectQueue items={all}/);
  assert.match(source("src/Home.tsx"), /View all projects/i);
});

import { deckProgress, deckDepth, deckHandoff, deckTerminalDwell } from "../src/project-deck.mjs";
test("scroll handoff is continuous, reversible, and clamps safely", () => {
  assert.equal(deckProgress(100, 500, 700, 142), 0);
  assert.equal(deckProgress(100, 500, 371, 142), .5);
  assert.equal(deckProgress(100, 500, 142, 142), 1);
  assert.equal(deckProgress(100, 500, 700, 142), 0);
  assert.equal(deckDepth(0, 0, .5), .5);
  assert.equal(deckDepth(1, 0, 1), 1);
  assert.equal(deckDepth(1, 2, 0), 0);
  assert.equal(deckDepth(5, 0, 1), 3);
});
test("native sticky project deck has tabs and small/reduced-motion fallback", () => {
  assert.match(source("src/Scenes.tsx"), /data-deck-marker/);
  assert.match(source("src/Scenes.tsx"), /card\.offsetHeight \+ top \+ i \* step \+ reserve <= height/);
  assert.match(source("src/project-slices.css"), /position:sticky/);
  assert.match(source("src/project-slices.css"), /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(source("src/Scenes.tsx"), /tt-slice-shutters/);
});

// Keep enough clearance for the mobile header when it returns on reverse scroll,
// without shifting the sticky origin with each direction change.
test("mobile deck reserves returned header clearance and reduced-motion tab jump is immediate", () => {
  assert.match(source("src/project-slices.css"), /--deck-top:68px; --deck-step:28px; --deck-bottom:86px/);
  assert.match(source("src/Scenes.tsx"), /reduce \? \{ immediate: true \} : \{ duration: \.42 \}/);
  assert.match(source("src/Scenes.tsx"), /reduce \? "instant" as ScrollBehavior : "smooth"/);
});

test("the last card gets a short real dwell spacer and every project has neutral glass", () => {
  const scene = source("src/Scenes.tsx");
  const css = source("src/project-slices.css");
  assert.match(scene, /deckTerminalDwell\(interval\)/);
  assert.match(scene, /className="tt-deck-tail" aria-hidden="true"/);
  assert.match(css, /\.tt-deck-list\.is-deck-stacked \.tt-deck-tail \{ display:block; height:var\(--deck-tail,0px\)/);
  assert.match(css, /--deck-surface:rgba\(6,8,11,\.40\)/);
  assert.doesNotMatch(css, /color-mix\(in srgb,var\(--project-accent\)/);
});
test("the website type view switch is icon-only but keeps its accessible name", () => {
  const scene = source("src/DomainPreview.tsx");
  assert.match(scene, /aria-label=\{tr\(grid\?"Carousel view":"Small icons"\)\}/);
  assert.doesNotMatch(scene, /<span>\{tr\(grid\?"Carousel view":"Small icons"\)\}<\/span>/);
  assert.match(source("src/domain-preview.css"), /\.tt-domain-preview \.tt-domain-view-toggle \{\s*width:44px;min-width:44px;height:44px/);
});
test("scroll handoff responds from the first pixel and final dwell stays short", () => {
  assert.equal(deckHandoff(88,88,480),0);
  assert.equal(deckHandoff(64,88,480),.05);
  assert.equal(deckHandoff(-152,88,480),.5);
  assert.equal(deckHandoff(-392,88,480),1);
  assert.equal(deckHandoff(64,88,480),.05);
  assert.equal(deckTerminalDwell(480),125);
  assert.equal(deckTerminalDwell(0),96);
  assert.equal(deckTerminalDwell(1000),156);
  assert.match(source("src/Scenes.tsx"), /const base = deck.getBoundingClientRect\(\).top/);
  assert.match(source("src/Scenes.tsx"), /if \(opacities\[i\] !== opacity\)/);
  assert.match(source("src/ToolsJourney.tsx"), /Math.min\(progress \* \.80, \.74\)/);
  assert.match(source("src/Motion.tsx"), /rootMargin: "0px 0px 18% 0px", threshold: 0.01/);
  assert.doesNotMatch(source("src/pages/ServicesPage.tsx"), /snap: \{/);
});
test("stacked cards preserve the previously settled inset throughout scrolling",()=>{
 const css=source("src/project-slices.css"),scene=source("src/Scenes.tsx");
 assert.match(css,/\.tt-deck-list\.is-deck-stacked \.tt-deck-face\{transform:scale\(\.973\)/);
 assert.doesNotMatch(scene,/setProperty\("--deck-scale"/);
 assert.match(scene,/deckHandoff\(/);
});
test("mobile Home domains start as two columns while preserving the alternate carousel",()=>{
 assert.match(source("src/DomainPreview.tsx"),/grid\?\?window.matchMedia\("\(max-width: 768px\)"\).matches/);
 assert.match(source("src/domain-preview.css"),/\.tt-domain-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});