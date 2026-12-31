import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { dispatchLaunchMail, handleLaunchDispatch, hashLaunchToken } from "../server/launch-mail.mjs";
import handler, { configureEnvironment } from "../server/handler.mjs";

const IST = Date.parse("2026-12-31T18:30:00Z");
const BERLIN = Date.parse("2026-12-31T23:00:00Z");
const token = "a".repeat(64), token2 = "b".repeat(64);
// Public official sender, mocked transport and fake credentials only.
const sender = "trinitytech27@gmail.com";
const env = {
  VERCEL_ENV: "production", SMTP_HOST: "smtp.gmail.com", SMTP_PORT: "465",
  SMTP_SECURE: "true", SMTP_USER: sender, SMTP_PASS: "test-only-fake-password",
  SMTP_FROM_EMAIL: '"Example Studio" <' + sender + '>',
};

function fakeRows(due = IST) {
  return [1, 2, 3].map(i => ({
    recipient_id: "00000000-0000-4000-8000-00000000000" + i,
    recipient_address: "person" + i + "@example.invalid",
    subject: "Fictional reviewed subject", body_text: "Fictional reviewed body.", body_html: null,
    send_due_at: new Date(due).toISOString(),
  }));
}
function fakeDb(rows = fakeRows(), { recordFailure = false, claimFailure = false } = {}) {
  const calls = [], records = [];
  let claimed = false;
  return { calls, records, rpc: async (name, args) => {
    calls.push({ name, args });
    if (name === "studio_claim_launch_mail") {
      if (claimFailure) return { error: { message: "synthetic DB failure" } };
      if (args.p_token_hash !== hashLaunchToken(token) || args.p_sender !== sender || claimed) return { data: [] };
      claimed = true;
      return { data: rows };
    }
    if (name === "studio_resolve_launch_mail") {
      records.push(args);
      return recordFailure ? { error: { message: "synthetic DB failure" } } : { data: true };
    }
    throw Error("Unexpected RPC.");
  } };
}

test("bodyless secret dispatch sends one exact approved SMTP email per recipient; uncertain is terminal", async () => {
  const db = fakeDb(), mails = [];
  const transportFactory = config => {
    assert.equal(config.sender, sender); assert.equal(config.smtpHost, "smtp.gmail.com");
    assert.equal(config.smtpPort, 465); assert.equal(config.smtpSecure, true);
    return { async sendMail(mail) {
      mails.push(mail);
      if (mail.to.startsWith("person1")) return { accepted: [mail.to], rejected: [] };
      if (mail.to.startsWith("person2")) return { accepted: [], rejected: [mail.to] };
      throw Error("Synthetic connection loss after DATA; cannot tell accepted vs not.");
    } };
  };
  const args = { client: db, token, environment: env, transportFactory, now: () => IST };
  const first = await dispatchLaunchMail(args);
  assert.deepEqual(first, { status: 200, body: { claimed: 3, accepted: 1, rejected: 1, uncertain: 1, expired: 0, recorded: 3, recordErrors: 0 } });
  assert.equal(mails.length, 3);
  assert.deepEqual(mails.map(x=>x.to).sort(), fakeRows().map(x=>x.recipient_address));
  for (const mail of mails) {
    assert.equal(mail.from, env.SMTP_FROM_EMAIL);
    assert.equal(mail.subject, "Fictional reviewed subject");
    assert.equal(mail.text, "Fictional reviewed body.");
    assert.equal(mail.cc, undefined); assert.equal(mail.bcc, undefined);
    assert.match(mail.messageId, /^<launch-[0-9a-f-]+@trinitytechin\.com>$/);
  }
  assert.deepEqual(db.records.map(c=>c.p_status).sort(), ["accepted","rejected","uncertain"]);
  assert.ok(db.records.find(c=>c.p_status==="accepted").p_provider_message_id);
  assert.ok(db.records.filter(c=>c.p_status!=="accepted").every(c=>c.p_provider_message_id===null));
  const second = await dispatchLaunchMail(args);
  assert.equal(second.body.claimed, 0); assert.equal(mails.length, 3);
  assert.ok(!JSON.stringify(first).includes("@example.invalid"));
});

test("invalid secrets, nonproduction, sender alias and no SMTP cannot claim or send", async () => {
  const db = fakeDb(); let attempts = 0;
  const transportFactory = () => ({ sendMail: async () => { attempts++; } });
  const base = { client: db, token, environment: env, transportFactory, now: () => IST };
  assert.equal((await dispatchLaunchMail({ ...base, token: "invalid" })).status, 404);
  assert.equal((await dispatchLaunchMail({ ...base, environment: { ...env, VERCEL_ENV: "preview" } })).status, 503);
  assert.equal((await dispatchLaunchMail({ ...base, environment: { ...env, SMTP_FROM_EMAIL: "other@example.invalid" } })).status, 503);
  assert.equal((await dispatchLaunchMail({ ...base, environment: { ...env, SMTP_USER: "other@example.invalid", SMTP_FROM_EMAIL: "other@example.invalid" } })).status, 503);
  assert.equal((await dispatchLaunchMail({ ...base, environment: { ...env, SMTP_PASS: "" } })).status, 503);
  assert.equal((await dispatchLaunchMail({ ...base, environment: { ...env, SMTP_SECURE: "false" } })).status, 503);
  assert.equal(db.calls.length, 0);
  const wrong = await dispatchLaunchMail({ ...base, token: token2 });
  assert.equal(wrong.body.claimed, 0); assert.equal(attempts, 0);
});

test("SQL claim or delivery recording failures and late/malformed rows never cause a repeat", async () => {
  let sends = 0;
  const transportFactory = () => ({ sendMail: async mail => { sends++; return { accepted: [mail.to], rejected: [] }; } });
  const base = { token, environment: env, transportFactory, now: () => IST };
  const claimFail = fakeDb(fakeRows(), { claimFailure: true });
  assert.equal((await dispatchLaunchMail({ ...base, client: claimFail })).status, 503);
  assert.equal(sends, 0);
  const expired = fakeDb();
  const late = await dispatchLaunchMail({ ...base, client: expired, now: () => IST + 90000 });
  assert.equal(late.body.expired, 3); assert.equal(sends, 0);
  const malformed = fakeDb([{ ...fakeRows()[0], recipient_address: "x@example.invalid,other@example.invalid" }]);
  assert.equal((await dispatchLaunchMail({ ...base, client: malformed })).status, 503);
  assert.equal(sends, 0);
  const lostRecord = fakeDb(fakeRows(), { recordFailure: true });
  const outcome = await dispatchLaunchMail({ ...base, client: lostRecord });
  assert.equal(outcome.body.accepted, 3); assert.equal(outcome.body.recordErrors, 3);
  assert.equal(sends, 3);
  await dispatchLaunchMail({ ...base, client: lostRecord });
  assert.equal(sends, 3);
});

test("HTTP endpoint rejects browser Origin, arbitrary body, GET and malformed bearer; no email send", async () => {
  const db = fakeDb(); let attempts = 0;
  const context = { client: db, environment: env, transportFactory: () => ({ async sendMail(){ attempts++; } }), now: () => IST };
  const req = { method: "POST", headers: { authorization: "Bearer " + token2, "content-length": "0" } };
  async function call(input) {
    let status, body;
    await handleLaunchDispatch(input, { set statusCode(value){status=value;}, end(value){body=JSON.parse(value);} }, context);
    return {status,body};
  }
  for (const bad of [
    {...req,method:"GET"},
    {...req,headers:{...req.headers,origin:"https://www.trinitytechin.com"}},
    {...req,headers:{...req.headers,authorization:"Bearer wrong"}},
    {...req,headers:{...req.headers,"content-length":"2"},body:"{}"},
    {...req,body:{to:"other@example.invalid"}},
    {...req,headers:{...req.headers,"transfer-encoding":"chunked"}},
  ]) assert.equal((await call(bad)).status,404);
  assert.equal(db.calls.length,0);
  assert.equal((await call(req)).body.claimed,0);
  assert.equal(attempts,0);
  try {
    configureEnvironment({ VERCEL_ENV: "production" });
    let status; let body;
    await handler({ url: "/api/launch-mail-dispatch",method:"POST",headers:{} }, {
      setHeader(){},set statusCode(value){status=value;},end(value){body=JSON.parse(value);}
    });
    assert.equal(status,404);assert.equal(body.error,"Not found.");
  } finally { configureEnvironment(undefined); }
});

test("real PostgreSQL schema: grants, fixed slots, exact clock window, atomic claim, no duplicate or payload mutation", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon;create role authenticated;create role service_role bypassrls;");
    const sql = await fs.readFile("supabase/migrations/20261231150729_launch_mail_schedule.sql","utf8");
    await db.exec(sql);
    const hash1 = hashLaunchToken(token), hash2=hashLaunchToken(token2);
    const b1 = (await db.query("insert into public.studio_launch_mail_batches(due_at,sender_email,token_sha256,recipient_count) values ($1,$2,$3,2) returning id",[new Date(IST).toISOString(),sender,hash1])).rows[0].id;
    const b2 = (await db.query("insert into public.studio_launch_mail_batches(due_at,sender_email,token_sha256,recipient_count) values ($1,$2,$3,1) returning id",[new Date(BERLIN).toISOString(),sender,hash2])).rows[0].id;
    await assert.rejects(db.query("insert into public.studio_launch_mail_batches(due_at,sender_email,token_sha256,recipient_count) values ($1,$2,$3,1)",[new Date(IST+300000).toISOString(),sender,"c".repeat(64)]));
    for(const [batch,recipient] of [[b1,"person1@example.invalid"],[b1,"person2@example.invalid"],[b2,"person3@example.invalid"]]){
      await db.query("insert into public.studio_launch_mail_recipients(batch_id,recipient_address,subject,body_text) values ($1,$2,'Fictitious subject','Fictitious text')",[batch,recipient]);
    }
    await assert.rejects(db.query("insert into public.studio_launch_mail_recipients(batch_id,recipient_address,subject,body_text) values ($1,'person1@example.invalid','Duplicate','Duplicate')",[b1]));
    await assert.rejects(db.query("insert into public.studio_launch_mail_recipients(batch_id,recipient_address,subject,body_text) values ($1,'person1@example.invalid','Duplicate across batches','Duplicate')",[b2]));
    for(const role of ["anon","authenticated"]){
      await db.exec("set role "+role);
      await assert.rejects(db.query("select * from public.studio_launch_mail_recipients"));
      await assert.rejects(db.query("select * from public.studio_launch_mail_batches"));
      await assert.rejects(db.query("select * from public.studio_claim_launch_mail($1,$2)",[hash1,sender]));
      await assert.rejects(db.query("select * from public.studio_launch_mail_status()"));
      await assert.rejects(db.query("select * from studio_launch_private.claim_at($1,$2,$3)",[hash1,sender,new Date(IST).toISOString()]));
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    await assert.rejects(db.query("update public.studio_launch_mail_recipients set body_text='Changed'"));
    await assert.rejects(db.query("update public.studio_launch_mail_batches set token_sha256='changed'"));
    await assert.rejects(db.query("insert into public.studio_launch_mail_recipients(batch_id,recipient_address,subject,body_text) values ($1,'extra@example.invalid','Extra','Extra')",[b1]));
    const claim=(hash,from,time)=>db.query("select * from studio_launch_private.claim_at($1,$2,$3)",[hash,from,new Date(time).toISOString()]);
    for(const [hash,from,time] of [[hash1,sender,IST-1],[hash1,sender,IST+90000],[hash2,sender,IST],[hash1,"other@example.invalid",IST],[hash2,sender,BERLIN-1]]){
      assert.equal((await claim(hash,from,time)).rows.length,0);
    }
    const first=await claim(hash1,sender,IST);
    assert.equal(first.rows.length,2);
    assert.equal((await claim(hash1,sender,IST+1000)).rows.length,0);
    await assert.rejects(db.query("update public.studio_launch_mail_batches set claimed_at=null where id=$1",[b1]));
    await assert.rejects(db.query("update public.studio_launch_mail_recipients set status='pending',claimed_at=null where batch_id=$1",[b1]));

    assert.equal((await claim(hash2,sender,BERLIN+90000)).rows.length,0);
    const second=await claim(hash2,sender,BERLIN+89999);
    assert.equal(second.rows.length,1);
    assert.equal((await claim(hash2,sender,BERLIN+89999)).rows.length,0);
    const rid=first.rows[0].recipient_id;
    const success=await db.query("select public.studio_resolve_launch_mail($1,'accepted','<fake@invalid.example>') as ok",[rid]);
    assert.equal(success.rows[0].ok,true);
    await assert.rejects(db.query("update public.studio_launch_mail_recipients set status='pending',claimed_at=null,resolved_at=null,provider_message_id=null where id=$1",[rid]));

    assert.equal((await db.query("select public.studio_resolve_launch_mail($1,'uncertain',null) as ok",[rid])).rows[0].ok,false);
    const summary=await db.query("select * from public.studio_launch_mail_status()");
    assert.equal(summary.rows.length,2);assert.equal(summary.rows[0].accepted,1);assert.equal(summary.rows[0].claimed,1);
    assert.ok(!JSON.stringify(summary.rows).includes("@example.invalid"));assert.ok(!JSON.stringify(summary.rows).includes(hash1));
  } finally { await db.close(); }
});
