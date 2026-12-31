/** Read-only project tracking. Credentials and token never enter chat history. */
export function isTrackingRequest(raw) {
  const q = String(raw).toLowerCase().trim();
  return !/\b(?:build|create|design|develop|add)\b/.test(q) &&
    /\b(?:track(?:ing)?\s+(?:(?:my|a|our|the)\s+)?project|track my (?:order|website)|(?:status|progress|update) (?:of|on|for) (?:my|our|the) project|my project (?:status|progress|update)|track project)\b/.test(q);
}
export async function getChatProjectStatus(code, email, request = fetch, signal) {
  const trackingCode = String(code).trim().toUpperCase();
  const registeredEmail = String(email).trim().toLowerCase();
  if (!trackingCode || !registeredEmail) throw new Error("Enter your tracking ID and registered email.");
  const post = async (body) => {
    const res = await request("/api/track", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal});
    const data = await res.json();
    if (!res.ok) throw new Error(res.status === 401 || res.status === 404 ? "We couldn't verify that project. Check your tracking ID and registered email." : "Project tracking is temporarily unavailable. Please try again.");
    return data;
  };
  const verified = await post({action:"verify",trackingCode,email:registeredEmail});
  if (typeof verified.token !== "string" || !verified.token) throw new Error("Unable to verify your project.");
  const data = await post({action:"status",trackingCode,token:verified.token});
  const p=data.project;
  if (!p || typeof p.title !== "string" || typeof p.statusLabel !== "string") throw new Error("Project status is unavailable.");
  return {title:p.title,statusLabel:p.statusLabel,progressPct:Number.isFinite(p.progressPct)?Math.max(0,Math.min(100,p.progressPct)):null,publicUpdate:typeof p.publicUpdate==="string"?p.publicUpdate:"",milestones:Array.isArray(p.milestones)?p.milestones.filter(m=>typeof m?.name==="string").map(m=>({name:m.name,completed:!!m.completed})):[]};
}
/** Explicit support-ticket submission, no project lookup, no fabricated reference. */
export async function createSupportTicket(details, request = fetch, signal) {
  const body={contactEmail:String(details.contactEmail||"").trim().toLowerCase(),rememberedTrackingId:String(details.rememberedTrackingId||"").trim(),rememberedEmail:String(details.rememberedEmail||"").trim().toLowerCase(),context:String(details.context||"").trim()};
  if(!body.contactEmail||!body.contactEmail.includes("@"))throw new Error("Enter a contact email you can access.");
  let res;try{res=await request("/api/support-ticket",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal})}catch{throw new Error("Support is temporarily unavailable. Please try again.")}
  let data;try{data=await res.json()}catch{throw new Error("Support is temporarily unavailable. Please try again.")}
  if(!res.ok||typeof data.reference!=="string"||!data.reference.trim())throw new Error(res.status===429?"Too many requests. Please wait and try again.":"We couldn't submit your ticket. Please try again or contact our team directly.");
  return data.reference;
}