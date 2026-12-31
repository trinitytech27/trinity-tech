import { T } from "../locale";
import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, Target, Eye } from "lucide-react";
import { brand, team } from "../content";
import { InnerIntro, InnerHeading, InnerStart } from "./InnerPage";
export default function AboutPage(){
 return <div className="tt-page tt-inner">
  <InnerIntro kicker="About Us" title="Our team"/>
  <section id="leadership" className="wrap tt-inner-section" data-section="Leadership" aria-label="Leadership"><div className="tt-inner-team">
   {team.map(m=><article className="tt-inner-card tt-inner-person" key={m.slug}>
    <div className="tt-inner-person-head"><div className="tt-avatar" aria-hidden="true">{m.initials}</div><div><span className="tt-eyebrow"><T>{m.role}</T></span><h3>{m.name}</h3></div></div>
    <div className="tt-inner-actions">{m.slug==="balu-boddukuri"?<a href="https://jose.trinitytechin.com/" className="tt-btn tt-btn-primary">Check profile <ArrowUpRight size={15}/></a>:<Link to={"/about/"+m.slug} className="tt-btn tt-btn-primary"><T>{"View profile"}</T> <ArrowUpRight size={15}/></Link>}<a href={"mailto:"+m.email} className="tt-inner-link" aria-label={"Email "+m.name}><Mail size={17}/><T>{"Email"}</T></a></div>
   </article>)}</div>
  </section>
  <section className="wrap tt-inner-section tt-more-info" data-section="Story" aria-label="Our story">
   <details><summary>About Trinity Tech</summary><InnerHeading title="Design. Build. Grow."/><p className="tt-inner-copy">Trinity Tech is based in Narasaraopet, Andhra Pradesh. {brand.core}</p><div className="tt-inner-rows">
    <article className="tt-inner-card tt-inner-service"><Target size={23}/><div><h3><T>{"Our Mission"}</T></h3><p>{brand.mission}</p></div></article>
    <article className="tt-inner-card tt-inner-service"><Eye size={23}/><div><h3><T>{"Our Vision"}</T></h3><p>{brand.vision}</p></div></article>
   </div></details>
   <div className="tt-inner-actions tt-inner-end"><InnerStart/></div>
  </section>
 </div>;
}