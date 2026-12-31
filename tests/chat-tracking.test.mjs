import test from "node:test";
import assert from "node:assert/strict";
import { getChatProjectStatus, isTrackingRequest, createSupportTicket } from "../src/chatTracking.mjs";
test("chat tracking intent is distinct from website build requests",()=>{
  for(const q of ["Track my project", "What is the status of my project?", "track project"]) assert.equal(isTrackingRequest(q),true);
  assert.equal(isTrackingRequest("Build a project tracking app"),false);
  assert.equal(isTrackingRequest("happy christmas"),false);
});
test("chat verifies with registered email then fetches authenticated public status only",async()=>{
  const calls=[];
  const result=await getChatProjectStatus(" test-123 "," EXAMPLE@example.test ",async(url,opts)=>{
    calls.push({url,body:JSON.parse(opts.body)});
    return {ok:true,json:async()=>calls.length===1?{token:"test_token"}:{project:{title:"Example",statusLabel:"In progress",progressPct:40,milestones:[{name:"Design",completed:true}],publicUpdate:"Design approved",privateNotes:"Do not disclose"}}};
  });
  assert.deepEqual(calls,[{url:"/api/track",body:{action:"verify",trackingCode:"TEST-123",email:"example@example.test"}},{url:"/api/track",body:{action:"status",trackingCode:"TEST-123",token:"test_token"}}]);
  assert.deepEqual(result,{title:"Example",statusLabel:"In progress",progressPct:40,publicUpdate:"Design approved",milestones:[{name:"Design",completed:true}]});
});
test("chat does not attempt status if verification fails",async()=>{
  let count=0;
  await assert.rejects(getChatProjectStatus("test","a@example.test",async()=>{count++;return {ok:false,status:404,json:async()=>({error:"private value"})}}),/couldn't verify/);
  assert.equal(count,1);
});
test("support ticket allows missing tracking ID or registered email and uses server-confirmed reference only",async()=>{
  const calls=[];
  const reference=await createSupportTicket({contactEmail:" test@example.test ",rememberedTrackingId:"",rememberedEmail:"old@example.test",context:"Forgot ID"},async(url,opts)=>{
    calls.push({url,body:JSON.parse(opts.body)});return {ok:true,status:201,json:async()=>({reference:"TT-SUPPORT-MOCK"})}
  });
  assert.equal(reference,"TT-SUPPORT-MOCK");
  assert.deepEqual(calls,[{url:"/api/support-ticket",body:{contactEmail:"test@example.test",rememberedTrackingId:"",rememberedEmail:"old@example.test",context:"Forgot ID"}}]);
});
test("support ticket never fabricates success if backend fails, returns no reference, or offline",async()=>{
  const payload={contactEmail:"a@example.test"};
  await assert.rejects(createSupportTicket(payload,async()=>({ok:false,status:503,json:async()=>({error:"private data"})})),/couldn't submit/);
  await assert.rejects(createSupportTicket(payload,async()=>({ok:true,status:200,json:async()=>({})})),/couldn't submit/);
  await assert.rejects(createSupportTicket(payload,async()=>{throw Error("network")}),/temporarily unavailable/);
});

test("assistant mounts exactly one sequential tracking panel", async()=>{
  const {readFileSync}=await import("node:fs");
  const source=readFileSync(new URL("../src/Assistant.tsx",import.meta.url),"utf8");
  assert.equal((source.match(/<ChatTracking\s+onClose=/g)||[]).length,1);
});
