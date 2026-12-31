import { T } from "../locale";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Mail, MessageCircle, Phone, Radar, Rocket, MapPin } from "lucide-react";
import { publicFaqs, mainContact } from "../content";
import { InnerIntro, InnerHeading } from "./InnerPage";
export default function ContactPage(){
 return <div className="tt-page tt-inner">
  <InnerIntro kicker="Contact" title="Get in touch"/>
  <section className="wrap tt-inner-section" data-section="Contact" aria-label="Contact Trinity Tech"><div className="tt-inner-services">
   <a className="tt-inner-card tt-inner-contact" href={"mailto:"+mainContact.email}><Mail size={22}/><div><small><T>{"Email"}</T></small><b>{mainContact.email}</b></div><ArrowUpRight size={18}/></a>
   <a className="tt-inner-card tt-inner-contact" href={mainContact.phoneHref}><Phone size={22}/><div><small><T>{"Call"}</T></small><b>{mainContact.phone}</b></div><ArrowUpRight size={18}/></a>
   <a className="tt-inner-card tt-inner-contact" href={mainContact.whatsappHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={22}/><div><small><T>{"WhatsApp"}</T></small><b>{mainContact.whatsapp}</b></div><ArrowUpRight size={18}/></a>
   <div className="tt-inner-card tt-inner-contact"><MapPin size={22}/><div><small>Based in</small><b>Narasaraopet, Andhra Pradesh</b></div></div>
  </div></section>
  <section className="wrap tt-inner-section" data-section="Next Steps" aria-label="Next steps"><InnerHeading title="Your project"/><div className="tt-inner-rows">
   <Link to="/project" className="tt-inner-card tt-inner-contact"><Rocket size={22}/><div><b><T>{"Start a project"}</T></b></div><ArrowRight size={18}/></Link>
   <Link to="/track" className="tt-inner-card tt-inner-contact"><Radar size={22}/><div><b><T>{"Track your project"}</T></b></div><ArrowRight size={18}/></Link>
  </div></section>
  <section className="wrap tt-inner-section tt-inner-faq" data-section="FAQ" aria-label="Frequently asked questions"><InnerHeading title="Frequently asked questions"/>{publicFaqs.map(f=><details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</section>
 </div>;
}