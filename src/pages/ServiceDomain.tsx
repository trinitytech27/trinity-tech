import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useT } from "../locale";
import { DomainArt } from "../DomainPreview";
import { domainProjectLink, type WebsiteDomain } from "../websiteDomains";
import { useRefreshOnLoad } from "../FX3D";
import { getDomainPosition } from "../domainNavigation";

const audience: Record<string,string> = {
 business:"Local businesses, service providers and established companies",
 ecommerce:"Retailers, brands and businesses selling physical or digital products",
 booking:"Salons, clinics, event organisers and reservation-based businesses",
 portfolio:"Students, freelancers, designers, developers and professionals",
 restaurant:"Restaurants, cafes, bakeries and cloud kitchens",
 shop:"Local retailers, boutiques and shops taking enquiries or WhatsApp orders",
 blog:"Creators, educators, publishers and businesses sharing useful content",
 agency:"Marketing agencies, startups, consultancies and creative studios",
 educational:"Schools, colleges, coaching centres and online academies",
 quiz:"Teachers, training teams, creators and community organisers",
 landing:"Product launches, campaigns, courses and lead-generation teams",
 invitation:"Couples, families and event organisers",
 survey:"Businesses, institutions and teams collecting structured feedback",
 gallery:"Photographers, videographers, artists and creative studios",
 custom:"Businesses and teams that need a tailored digital workflow"
};

export default function ServiceDomain({type}:{type:WebsiteDomain}){
 useRefreshOnLoad();
 const tr=useT();
 const location=useLocation(),navigate=useNavigate();
 const homeKey=location.state?.domainHomeKey;
 const fromHome=typeof homeKey==="string" && !!getDomainPosition(homeKey);
 return <div className="tt-page tt-domain-service tt-inner" data-domain={type.key}>
  <section className="wrap tt-domain-service-wrap" data-section="Services" aria-labelledby="tt-domain-service-title">
   {fromHome?<button type="button" className="tt-domain-back tt-domain-return" onClick={()=>navigate(-1)}><ArrowLeft size={18}/> {tr("Back to website types")}</button>:
   <Link to="/services" className="tt-domain-back"><ArrowLeft size={18}/> {tr("All services")}</Link>}
   <div className="tt-domain-service-grid">
    <div className="tt-domain-service-text">
     <span className="tt-eyebrow">{tr("Website types")} / {tr("Services")}</span>
     <h1 id="tt-domain-service-title">{tr(type.title)}</h1>
     <p className="tt-domain-service-sub">{tr(type.sub)}</p>

     <div className="tt-domain-service-actions">
      <a href={type.demo.url} target="_blank" rel="noopener noreferrer" className="tt-btn tt-btn-ghost tt-domain-prototype">{tr("Check prototype")} <ArrowUpRight size={19}/></a>
      <Link to={domainProjectLink(type)} className="tt-btn tt-btn-primary tt-domain-project">{tr("Get your "+type.noun+" project")} <ArrowRight size={19}/></Link>
     </div>
    </div>
    <DomainArt type={type} photo/>
   </div>
   <div className="tt-domain-service-info">
    <article className="tt-domain-info-panel">
     <span className="tt-eyebrow">{tr("Who it is for")}</span>
     <h2>{tr("About this website type")}</h2>
     <p>{tr(audience[type.key])}.</p>
     <p>{tr(type.desc)}</p>
    </article>
    <article className="tt-domain-info-panel">
     <span className="tt-eyebrow">{tr("What it can include")}</span>
     <h2>{tr("Features")}</h2>
     <ul>{type.tags.map(tag=><li key={tag}><CheckCircle2 size={18}/><span>{tr(tag)}</span></li>)}</ul>
     <p className="tt-domain-detail-note">{tr("We tailor the features, design and quote to your business.")}</p>
    </article>
   </div>
  </section>
 </div>;
}
