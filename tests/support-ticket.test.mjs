
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import handler,{configureEnvironment} from "../server/handler.mjs";
import {supportTicketInput,newSupportReference} from "../server/support-tickets.mjs";
async function submit(body,origin="http://localhost:3100"){
 let status;let data;
 await handler({url:"/api/support-ticket",method:"POST",headers:{origin,"x-forwarded-for":"203.0.113.3"},body},{setHeader(){},set statusCode(v){status=v},end(v){data=JSON.parse(v)}});
 return {status,data};
}
test("support validation keeps minimal bounded details and rejects email/header injection",()=>{
 assert.deepEqual(supportTicketInput({contactEmail:" Test@Example.invalid ",context:"Hello\nWorld",rememberedTrackingId:"TT-004",ignored:"never saved"}),{contact_email:"test@example.invalid",context:"Hello World",remembered_email:"",remembered_tracking_id:"TT-004"});
 for(const body of [{},{contactEmail:"bad"},{contactEmail:"a@example.invalid\r\nBcc:b@test.invalid"},{contactEmail:"a@example.invalid",context:"x".repeat(501)}])assert.throws(()=>supportTicketInput(body));
 assert.match(newSupportReference(),/^TS-[A-F0-9]{32}$/);
 assert.notEqual(newSupportReference(),newSupportReference());
});
test("real public endpoint uses limits and returns only persisted opaque reference; no automatic emailing",async()=>{
 const saved=[],scopes=[];const prior=global.fetch;
 configureEnvironment({SUPABASE_URL:"https://fake.supabase.test",SUPABASE_SERVICE_ROLE_KEY:"fake-key",RATE_LIMIT_SALT:"fake-salt"});
 let blocked=false,fail=false;
 global.fetch=async(input,init)=>{
  const u=new URL(typeof input==="string"||input instanceof URL?input:input.url);
  const body=JSON.parse(init?.body||"{}");
  if(u.pathname.endsWith("/rpc/studio_limit")){scopes.push(body);return Response.json(!blocked);}
  if(u.pathname.endsWith("/studio_support_tickets")&&init.method==="POST"){
   if(fail)return Response.json({message:"synthetic DB failure"},{status:500});
   saved.push(body);return Response.json({reference:body.reference},{status:201});
  }
  throw Error("Unexpected network call in isolated test: "+u.pathname);
 };
 try{
  assert.equal((await submit({contactEmail:"not-email"})).status,400);
  assert.equal((await submit({contactEmail:"ok@example.invalid"},"https://evil.invalid")).status,403);
  const result=await submit({contactEmail:"ok@example.invalid",rememberedTrackingId:"TT-003"});
  assert.equal(result.status,201);
  assert.deepEqual(Object.keys(result.data),["reference"]);
  assert.equal(saved.length,1);assert.equal(saved[0].reference,result.data.reference);assert.equal(saved[0].remembered_tracking_id,"TT-003");
  assert.equal(scopes.length,2);assert.deepEqual(scopes.map(s=>s.maximum),[4,100]);assert.notEqual(scopes[0].key_value,scopes[1].key_value);
  fail=true;const bad=await submit({contactEmail:"ok@example.invalid"});assert.equal(bad.status,503);assert.equal(bad.data.reference,undefined);
  blocked=true;assert.equal((await submit({contactEmail:"ok@example.invalid"})).status,429);assert.equal(saved.length,1);
 }finally{global.fetch=prior;configureEnvironment(undefined);}
});
test("ticket migration is private and only permits unlocked admin to review/update status",async()=>{
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema studio_private;grant usage on schema studio_private to authenticated;create function studio_private.owner_unlocked() returns boolean language sql stable as $$select coalesce(current_setting('test.unlocked',true),'')='yes'$$;`);
 await db.exec(await fs.readFile("supabase/migrations/20261231004500_support_tickets.sql","utf8"));
 const ref=newSupportReference();
 await db.query("set role service_role");await db.query("insert into studio_support_tickets(reference,contact_email) values ($1,$2)",[ref,"fake@example.invalid"]);
 await db.exec("reset role;set role anon");await assert.rejects(db.query("select * from studio_support_tickets"));await assert.rejects(db.query("insert into studio_support_tickets(reference,contact_email) values ('fake','a')"));
 await db.exec("reset role;set role authenticated");assert.equal((await db.query("select * from studio_support_tickets")).rows.length,0);
 await db.exec("select set_config('test.unlocked','yes',false)");assert.equal((await db.query("select * from studio_support_tickets")).rows.length,1);
 await db.query("update studio_support_tickets set status='reviewing'");
 assert.equal((await db.query("select status from studio_support_tickets")).rows[0].status,"reviewing");
 await assert.rejects(db.query("update studio_support_tickets set contact_email='modified@example.invalid'"));
 await assert.rejects(db.query("delete from studio_support_tickets"));
 await db.close();
});
