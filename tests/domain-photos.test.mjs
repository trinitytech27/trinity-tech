import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import sharp from "sharp";

const folder=new URL("../public/brand/domain-photos/",import.meta.url);
test("every homepage domain has two valid optimized local photographs", async ()=>{
 const source=await readFile(new URL("../src/content.ts",import.meta.url),"utf8");
 const part=source.split("export const siteTypes = [")[1];
 const match=part.slice(0,part.indexOf("];"));
 const keys=[...match.matchAll(/key: "([^"]+)"/g)].map(m=>m[1]);
 assert.equal(keys.length,15);
 const entries=await readdir(folder);
 assert.equal(entries.length,30);
 let total=0;
 for(const key of keys){
  for(const [name,w,h] of [[key+".webp",960,640],[key+"-480.webp",480,320]]){
   const file=new URL(name,folder);
   const meta=await sharp(await readFile(file)).metadata();
   assert.equal(meta.format,"webp",name);
   assert.equal(meta.width,w,name);
   assert.equal(meta.height,h,name);
   const size=(await stat(file)).size;
   assert.ok(size<200000,name+" should remain optimized");
   total+=size;
  }
 }
 assert.ok(total<1_100_000,"photo assets should stay below 1.1MB");
});
