
import { useMemo, useState } from "react";
import { Mail, LifeBuoy, RefreshCw } from "lucide-react";
type Ticket={reference:string;contact_email:string;remembered_email?:string;remembered_tracking_id?:string;context?:string;status:"open"|"reviewing"|"resolved";created_at:string};
type Props={tickets:Ticket[];ready:boolean;api:(body:any)=>Promise<any>;onChanged:()=>Promise<void>};
export default function SupportTickets({tickets,ready,api,onChanged}:Props){
 const [query,setQuery]=useState("");
 const [status,setStatus]=useState("all");
 const [busy,setBusy]=useState<string|null>(null);
 const [feedback,setFeedback]=useState("");
 const shown=useMemo(()=>tickets.filter(t=>(status==="all"||t.status===status)&&(!query.trim()||[t.reference,t.contact_email,t.remembered_tracking_id,t.remembered_email].some(v=>String(v||"").toLowerCase().includes(query.trim().toLowerCase())))),[tickets,query,status]);
 const setTicketStatus=async(ticket:Ticket,next:Ticket["status"])=>{
  setBusy(ticket.reference);setFeedback("");
  try{await api({action:"support-ticket-status",reference:ticket.reference,status:next});await onChanged();setFeedback("Ticket status saved.");}
  catch(err){setFeedback((err as Error).message||"Ticket status could not be saved.");}
  finally{setBusy(null);}
 };
 return <div className="tt-ax-card tt-support-queue">
  <div className="tt-ax-head"><div><span className="tt-ax-kicker"><LifeBuoy size={14}/>Tracking recovery</span><h3>Support tickets</h3></div><button type="button" className="button secondary" disabled={!!busy} onClick={()=>void onChanged()}><RefreshCw size={14}/>&nbsp;Refresh</button></div>
  <p className="tt-ax-note">Review customer-submitted recovery requests. Remembered details are unverified. Check records privately before manually replying; never disclose project information without verifying ownership.</p>
  {!ready?<p className="tt-ax-note" role="status">Support ticket storage isn't connected. The queue will appear when the support migration is applied.</p>:<>
    <div className="tt-admin-filter"><label>Search<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Reference, email or tracking ID"/></label>
      <label>Status<select aria-label="Support status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All</option><option value="open">Open</option><option value="reviewing">Reviewing</option><option value="resolved">Resolved</option></select></label>
      <span role="status" className="tt-admin-filter-count">{shown.length} of {tickets.length} tickets</span>
    </div>
    {shown.length===0?<p className="tt-ax-note">No matching tickets.</p>:shown.map(t=><article key={t.reference} className="tt-support-ticket">
      <header><strong>{t.reference}</strong><span>{new Date(t.created_at).toLocaleDateString()}</span></header>
      <dl className="tt-set-dl"><div><dt>Contact</dt><dd>{t.contact_email}</dd></div><div><dt>Remembered ID</dt><dd>{t.remembered_tracking_id||"Not provided"}</dd></div><div><dt>Remembered email</dt><dd>{t.remembered_email||"Not provided"}</dd></div><div><dt>Context</dt><dd>{t.context||"Not provided"}</dd></div></dl>
      <div className="tt-ax-actions"><label>Status<select aria-label={"Status for "+t.reference} value={t.status} disabled={!!busy} onChange={e=>void setTicketStatus(t,e.target.value as Ticket["status"])}><option value="open">Open</option><option value="reviewing">Reviewing</option><option value="resolved">Resolved</option></select></label>
      <a className="button secondary" href={"mailto:"+encodeURIComponent(t.contact_email)+"?subject="+encodeURIComponent("Trinity Tech support "+t.reference)}><Mail size={15}/>Draft manual reply</a></div>
    </article>)}
  </>}
  {feedback&&<p role="status" className="tt-ax-status">{feedback}</p>}
 </div>;
}
