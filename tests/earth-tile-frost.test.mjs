import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {earthTileCrop} from "../src/earthTileFrost.ts";

test("mobile grid aligns adjacent clipped crops to the same Earth",()=>{
 const earth={left:0,top:0,width:390,height:844};
 const a=earthTileCrop({left:15,top:300,width:175,height:106},earth,.78);
 const b=earthTileCrop({left:200,top:300,width:175,height:106},earth,.78);
 const first=p=>p.position.split(",")[0].split(" ").map(parseFloat);
 assert.equal(first(a)[0]-first(b)[0],185);
 assert.equal(first(a)[1],first(b)[1]);
 assert.equal(a.size,b.size);
 const below=earthTileCrop({left:15,top:416,width:175,height:106},earth,.78);
 assert.equal(first(a)[1]-first(below)[1],116);
});
test("compact cards use matching backdrop-only glass without filtering text",()=>{
 const css=readFileSync(new URL("../src/mobile-first.css",import.meta.url),"utf8");
 assert.match(css,/\.tt-tile-frost-aligned::before\s*\{[^}]*filter:blur\(7px\)/s);
 assert.match(css,/\.tt-tile-frost-aligned\s*\{[^}]*backdrop-filter:none!important/s);
 const home=readFileSync(new URL("../src/DomainPreview.tsx",import.meta.url),"utf8");
 const services=readFileSync(new URL("../src/pages/ServicesPage.tsx",import.meta.url),"utf8");
 assert.match(home,/useEarthTileFrost\(sectionRef,"\.tt-domain-grid-card",grid&&inView\)/);
 assert.match(services,/useEarthTileFrost\(catalogRef,"\.tt-domain-tile",true\)/);
});
