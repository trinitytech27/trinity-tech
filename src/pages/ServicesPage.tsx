import { useRef } from "react";
import { useEarthTileFrost } from "../earthTileFrost";
import { T, useT } from "../locale";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CheckCircle2, Code, Palette, Briefcase, RefreshCw, Sparkles } from "lucide-react";
import { deliverables, pillars, steps, siteTypes } from "../content";
import { useRefreshOnLoad } from "../FX3D";
import { domainServiceLink, domainProjectLink, websiteDomain } from "../websiteDomains";
import ServiceDomain from "./ServiceDomain";
import { InnerIntro, InnerStart } from "./InnerPage";
const icons=[Code,Palette,Briefcase,RefreshCw,Sparkles];
export default function ServicesPage(){
 const [params]=useSearchParams();const type=websiteDomain(params.get("type"));return type?<ServiceDomain key={type.key} type={type}/>:<ServicesOverview/>;
}
function ServicesOverview(){
 useRefreshOnLoad();const tr=useT();
 const catalogRef=useRef<HTMLElement>(null);
 useEarthTileFrost(catalogRef,".tt-domain-tile",true);
 return <div className="tt-page tt-inner tt-services-compact">
  <InnerIntro kicker="Services" title="Website types"/>
  <section ref={catalogRef} className="wrap tt-inner-section tt-domain-catalog" data-section="Domains" aria-label="Websites we build">
   <div className="tt-domain-tiles">{siteTypes.map(t=><article className="tt-inner-card tt-domain-tile" key={t.key}>
    <Link to={domainServiceLink(t)} className="tt-domain-tile-main" aria-label={tr(t.title)+" - "+tr("Details")}><img src={"/brand/domain-photos/"+t.key+"-480.webp"} alt="" width={480} height={320} loading="lazy" decoding="async"/><h3><T>{t.title}</T><ArrowRight size={15} aria-hidden="true"/></h3></Link>
    <div className="tt-domain-tile-actions"><a aria-label={tr("Check prototype")+" - "+tr(t.title)} title={tr("Check prototype")} href={t.demo.url} target="_blank" rel="noopener noreferrer">Demo <ArrowUpRight size={13}/></a><Link aria-label={tr("Start a project")+" - "+tr(t.title)} to={domainProjectLink(t)}><T>{"Start"}</T> <ArrowRight size={13}/></Link></div>
   </article>)}</div>
  </section>
  <section className="wrap tt-inner-section tt-more-info" aria-label="More about our services">
   <details><summary><T>{"What we do"}</T></summary><div className="tt-inner-services">{pillars.map((p,i)=>{const Icon=icons[i]??Code;return <article className="tt-inner-card tt-inner-service" key={p.key}><Icon size={23} aria-hidden="true"/><div><h3><T>{p.title}</T></h3><p><T>{p.desc}</T></p></div></article>})}</div></details>
   <details><summary><T>{"How we work"}</T></summary><ol className="tt-inner-process">{steps.map(s=><li key={s.step}><b>{s.step}</b><div><h3><T>{s.title}</T></h3><p><T>{s.desc}</T></p></div></li>)}</ol></details>
   <details><summary><T>{"Included with every project"}</T></summary><div className="tt-inner-rows">{deliverables.map(d=><article key={d.title} className="tt-inner-card tt-inner-service"><CheckCircle2 size={20} aria-hidden="true"/><div><h3><T>{d.title}</T></h3><p><T>{d.desc}</T></p></div></article>)}</div></details>
   <div className="tt-inner-actions tt-inner-end"><InnerStart/></div>
  </section>
 </div>;
}