import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { team } from "../content";
import { InnerIntro, InnerHeading, InnerStart } from "./InnerPage";
export default function ProfilePage(){
 const {slug}=useParams();const person=team.find(m=>m.slug===slug);
 return <div className="tt-page tt-inner">
  <InnerIntro kicker="Leadership" title={person?.name??"Profile not found"} sub={person?person.role+" of Trinity Tech":"This profile does not exist."}/>
  <section className="wrap tt-inner-section tt-inner-profile" aria-label={person?.name??"Profile"}>
   {person&&<article className="tt-inner-card tt-inner-person"><div className="tt-avatar" aria-hidden="true">{person.initials}</div><InnerHeading title="About"/><p>{person.bio}</p><ul className="tt-inner-tags">{person.focus.map(f=><li key={f}>{f}</li>)}</ul><div className="tt-inner-actions"><a href={person.linkedin} target="_blank" rel="noopener noreferrer" className="tt-btn tt-btn-primary">LinkedIn <ArrowUpRight size={15}/></a><a href={"mailto:"+person.email} className="tt-inner-link"><Mail size={17}/> Email</a>{person.slug==="balu-boddukuri"&&<a href="https://jose.trinitytechin.com/" className="tt-inner-link">Portfolio <ArrowUpRight size={15}/></a>}</div></article>}
   <div className="tt-inner-actions tt-inner-end"><Link to="/about#leadership" className="tt-btn tt-btn-ghost"><ArrowLeft size={16}/> Leadership</Link><Link to="/work" className="tt-inner-link">See our work</Link><InnerStart/></div>
  </section>
 </div>;
}