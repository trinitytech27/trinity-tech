import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("only Home renders the shared contact-showcase and the approved Home and Work decks stay separate",()=>{
 assert.match(source("src/App.tsx"),/\{isHome && <ContactStrip \/>\}/);
 assert.match(source("src/Home.tsx"),/<ProjectQueue items=\{p.slice\(0, 3\)\}/);
 assert.match(source("src/pages/WorkPage.tsx"),/<ProjectQueue items=\{all\}/);
});
test("Services has all domain routes and no mandatory pinned/snap presentation",()=>{
 const s=source("src/pages/ServicesPage.tsx");
 assert.match(s,/siteTypes.map/);assert.match(s,/domainServiceLink\(t\)/);assert.match(s,/domainProjectLink\(t\)/);assert.match(s,/href=\{t.demo.url\}/);
 assert.doesNotMatch(s,/ServiceOrbit|LayerStack|pin:|snap:/);
});
test("About uses one always-readable leadership collection and correct Balu link",()=>{
 const s=source("src/pages/AboutPage.tsx");assert.match(s,/team.map/);assert.match(s,/https:\/\/jose.trinitytechin.com\//);assert.doesNotMatch(s,/TeamAtom|tt-flip|<Journey/);
});
test("Contact and booking preserve essential actions without redundant showcase",()=>{
 const c=source("src/pages/ContactPage.tsx");assert.match(c,/<InnerIntro kicker="Contact"/);assert.match(c,/mainContact.phoneHref/);assert.match(c,/mainContact.whatsappHref/);assert.match(c,/<details key=\{f.q\}>/);assert.doesNotMatch(c,/BookingWave|ContactStrip/);
 const b=source("src/Contact.tsx");assert.doesNotMatch(b,/className="tt-bk-type-art"/);assert.match(b,/\.\.\.\(type\?\.includes \|\| \[\]\)/);
});
test("inner heading motion never hides content and reduced motion disables it",()=>{
 const css=source("src/pages/inner-pages.css");assert.match(css,/\.motion-ready \.tt-inner \.tt-inner-heading\[data-reveal\]\{opacity:\.86/);assert.match(css,/prefers-reduced-motion:reduce/);
});
test("Work starts with the approved project deck and does not repeat domains",()=>{
 const w=source("src/pages/WorkPage.tsx");assert.match(w,/<ProjectQueue items=\{all\} n="01" direct/);assert.doesNotMatch(w,/prototypes|InnerIntro|siteTypes/);
});
test("Services displays mobile two-column domains first and optional supplementary information below",()=>{
 const s=source("src/pages/ServicesPage.tsx"),css=source("src/pages/inner-pages.css");
 assert.ok(s.indexOf("siteTypes.map")<s.indexOf("<details>"));assert.match(css,/\.tt-domain-tiles\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/html\[data-route="\/track"\] \.contact-grid \.form-panel\{[^}]*background:rgba\(6,8,11,\.42\)!important;[^}]*backdrop-filter:blur\(6px\)/);
});
test("full navigation order is Home Work Services Track Contact About; Start is separate",()=>{
 const nav=source("src/components/SiteNav.tsx");
 const full=nav.slice(nav.indexOf("const ROUTES:"),nav.indexOf("const mobileQuery"));
 const hrefs=[...full.matchAll(/href:"([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(hrefs,["/","/work","/services","/track","/contact","/about"]);
 assert.match(nav,/<NavLink to="\/project" className="nav-cta-btn"/);
 const dock=nav.slice(nav.indexOf("const entries:"),nav.indexOf("const selected="));
 assert.deepEqual([...dock.matchAll(/href:"([^"]+)"/g)].map(m=>m[1]),["/","/track","/contact","/project"]);
});