import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Briefcase, ShoppingCart, CalendarCheck, User, Utensils, Store, BookOpen, Layers, GraduationCap, CircleHelp, Rocket, PartyPopper, ClipboardList, Camera, CodeXml, LayoutGrid, PanelsTopLeft, type LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { requestPageTransition } from "./PageTransition";
import { siteTypes } from "./content";
import { useT } from "./locale";
import { ScrollTrigger } from "./scroll";
import { domainServiceLink, type WebsiteDomain } from "./websiteDomains";
import { domainLayoutTop, getDomainPosition, rememberDomainPosition, domainSwipeDirection } from "./domainNavigation";
import DomainIllustration from "./DomainIllustration";
import { useEarthTileFrost } from "./earthTileFrost";
import "./domain-preview.css";

const icons: Record<string, LucideIcon> = {
 business:Briefcase,ecommerce:ShoppingCart,booking:CalendarCheck,portfolio:User,restaurant:Utensils,
 shop:Store,blog:BookOpen,agency:Layers,educational:GraduationCap,quiz:CircleHelp,landing:Rocket,
 invitation:PartyPopper,survey:ClipboardList,gallery:Camera,custom:CodeXml
};

export function DomainArt({type,photo=false}:{type:WebsiteDomain;photo?:boolean}){
 if(photo){
  const file="/brand/domain-photos/"+type.key;
  return <div className="tt-domain-art tt-domain-art-photo" data-photo={type.key} aria-hidden="true">
   <picture>
    <img className="tt-domain-photo" src={file+".webp"} srcSet={file+"-480.webp 480w, "+file+".webp 960w"}
     sizes="(max-width: 768px) 92vw, (max-width: 1100px) 43vw, 560px"
     width={960} height={640} alt="" decoding="async" draggable={false}/>
   </picture>
  </div>;
 }
 return <div className="tt-domain-art tt-domain-art-new" aria-hidden="true">
  <div className="tt-domain-art-glow"/>
  <DomainIllustration type={type}/>
  <img className="tt-domain-art-mark" src="/brand/trinity-emblem.svg" alt=""/>
 </div>;
}

export default function DomainPreview(){
 const tr=useT(),location=useLocation();
 const [{active,direction},setSlide]=useState(()=>({active:getDomainPosition(location.key)?.active||0,direction:1}));
 const [grid,setGrid]=useState(()=>getDomainPosition(location.key)?.grid??window.matchMedia("(max-width: 768px)").matches);
 const [hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [inView,setInView]=useState(false);
 const [pageVisible,setPageVisible]=useState(()=>!document.hidden);
 const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const sectionRef=useRef<HTMLElement>(null);
 const slideWindowRef=useRef<HTMLDivElement>(null);
 const gesture=useRef<{id:number;x:number;y:number}|null>(null);
 const suppressClick=useRef(false);
 const [touching,setTouching]=useState(false);
 useEffect(()=>{
  const mq=window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMotion=()=>setReducedMotion(mq.matches);
  const onVisibility=()=>setPageVisible(!document.hidden);
  mq.addEventListener("change",onMotion);
  document.addEventListener("visibilitychange",onVisibility);
  const section=sectionRef.current;
  const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:0.20});
  if(section)observer.observe(section);
  return()=>{mq.removeEventListener("change",onMotion);document.removeEventListener("visibilitychange",onVisibility);observer.disconnect();};
 },[]);
 const originState={domainHomeKey:location.key};
 const remember=(e:React.MouseEvent<HTMLAnchorElement>,domain:string)=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  rememberDomainPosition(location.key,{active,grid,domain,top:domainLayoutTop(e.currentTarget),scrollY:window.scrollY});
  e.preventDefault(); requestPageTransition(e.currentTarget.getAttribute("href") || "/services",e.currentTarget,originState);
 };
 const current=siteTypes[active],total=siteTypes.length;
 useEarthTileFrost(sectionRef,".tt-domain-grid-card",grid&&inView);
 // The grid changes the page height; refresh downstream scroll choreography.
 useLayoutEffect(()=>{
  const frame=requestAnimationFrame(()=>ScrollTrigger.refresh());
  return()=>cancelAnimationFrame(frame);
 },[grid]);
 // Match the exact continuous Earth behind the glass. Chrome can omit the
 // fixed negative-z Earth from native backdrop-filter sampling. A clipped
 // copy of the same viewport crop provides real frosting without blurring
 // the photo, text, or moving slide. Only update the crop when visible.
 useLayoutEffect(()=>{
  const panel=slideWindowRef.current;
  const earth=document.querySelector<HTMLElement>(".tt-global-earth");
  if(grid||!panel||!earth||!inView)return;
  let frame=0;
  const align=()=>{
   frame=0;
   const r=panel.getBoundingClientRect(), e=earth.getBoundingClientRect();
   if(!r.width||!e.width||!e.height)return;
   const pad=12, x=e.left-r.left+pad, y=e.top-r.top+pad;
   // All four approved Earth textures have identical 1672:941 dimensions.
   const iw=Math.max(e.width,e.height*1672/941), ih=iw*941/1672;
   panel.style.setProperty("--tt-frost-bg-size",`${e.width}px ${e.height}px, ${iw}px ${ih}px`);
   panel.style.setProperty("--tt-frost-bg-position",`${x}px ${y}px, ${x+(e.width-iw)/2}px ${y+(e.height-ih)*.78}px`);
   panel.classList.add("tt-domain-frost-aligned");
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(align);};
  align();
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule,{passive:true});
  const observer=new ResizeObserver(schedule);observer.observe(panel);observer.observe(earth);
  return()=>{if(frame)cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);panel.classList.remove("tt-domain-frost-aligned");};
 },[grid,inView]);
 const select=(direction:number)=>setSlide(s=>({active:(s.active+direction+total)%total,direction}));
 const canAuto=!grid&&!hovered&&!focused&&!touching&&inView&&pageVisible&&!reducedMotion;
 // One quiet advance every five seconds, no timers while off-screen or interacting.
 useEffect(()=>{
  if(!canAuto)return;
  const timer=window.setTimeout(()=>setSlide(s=>({active:(s.active+1)%total,direction:1})),5000);
  return()=>window.clearTimeout(timer);
 },[canAuto,active,total]);
 return <section ref={sectionRef} className="tt-domain-preview" aria-label={tr("Website types")} aria-roledescription={grid?undefined:"carousel"}>
  <header className="tt-domain-heading">
   <div><span className="tt-eyebrow">{tr("Services")}</span><h2 className="tt-title">{tr("Website types")}</h2></div>
   <div className="tt-domain-heading-actions">
    <Link to="/services" className="tt-domain-all">{tr("Explore all services")} <ArrowUpRight size={16}/></Link>
    <button type="button" className={"tt-domain-view-toggle"+(grid?" is-grid":"")} aria-controls="tt-domain-view" aria-pressed={grid} aria-label={tr(grid?"Carousel view":"Small icons")} title={tr(grid?"Carousel view":"Small icons")} onClick={()=>{setGrid(value=>!value);setHovered(false);setFocused(false);setTouching(false);gesture.current=null;suppressClick.current=false;}}>
     {grid?<PanelsTopLeft size={20} aria-hidden="true"/>:<LayoutGrid size={20} aria-hidden="true"/>}
    </button>
   </div>
  </header>
  {grid ? <div id="tt-domain-view" className="tt-domain-grid" aria-label={tr("Website types")}>
   {siteTypes.map(type=>{
    const Icon=icons[type.key]||CodeXml;
    return <Link key={type.key} to={domainServiceLink(type)} state={originState} onClick={e=>remember(e,type.key)} data-domain-origin="home" className="tt-domain-grid-card" data-domain={type.key} aria-label={tr(type.title)+" - "+tr("View details")}>
     <span className="tt-domain-grid-icon"><Icon size={25} strokeWidth={1.65} aria-hidden="true"/></span>
     <span className="tt-domain-grid-title">{tr(type.title)}</span>
     <ArrowUpRight className="tt-domain-grid-arrow" size={14} aria-hidden="true"/>
    </Link>;
   })}
  </div> : <div id="tt-domain-view" className="tt-domain-carousel" onPointerEnter={e=>{if(e.pointerType==="mouse")setHovered(true)}} onPointerLeave={()=>setHovered(false)} onFocusCapture={e=>setFocused(e.target instanceof HTMLElement&&e.target.matches(":focus-visible"))} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false)}} onKeyDown={e=>{
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();select(e.key==="ArrowLeft"?-1:1);}
  }}>
   <button type="button" className="tt-domain-arrow tt-domain-prev" onClick={()=>select(-1)} aria-label={tr("Previous website type")}><ArrowLeft size={23}/></button>
   <div ref={slideWindowRef} className="tt-domain-slide-window"
    onPointerDown={e=>{
     if(!e.isPrimary)return;
     suppressClick.current=false;
     if(e.pointerType!=="touch")return;
     gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY};
     setTouching(true);
    }}
    onPointerUp={e=>{
     const start=gesture.current;
     if(!start||start.id!==e.pointerId)return;
     const dx=e.clientX-start.x,dy=e.clientY-start.y;
     gesture.current=null;
     setTouching(false);
     const swipe=domainSwipeDirection(dx,dy);
     if(swipe){
      suppressClick.current=true;
      select(swipe);
     }
    }}
    onPointerCancel={e=>{
     if(gesture.current?.id===e.pointerId){
      gesture.current=null;
      setTouching(false);
     }
    }}
    onClickCapture={e=>{
     if(suppressClick.current&&e.detail!==0){
      e.preventDefault();
      e.stopPropagation();
      suppressClick.current=false;
     }
    }}>
    <span className="tt-domain-frost-source" aria-hidden="true"/>
    <Link key={current.key} to={domainServiceLink(current)} state={originState} onClick={e=>remember(e,current.key)} data-domain-origin="home" data-domain={current.key} className="tt-domain-slide" style={{"--tt-slide-from":direction===1?"18px":"-18px"} as React.CSSProperties} aria-label={tr(current.title)+" - "+tr("View details")}>
     <div className="tt-domain-slide-copy">
      <span className="tt-domain-index">{String(active+1).padStart(2,"0")} / {String(total).padStart(2,"0")}</span>
      <h3>{tr(current.title)}</h3>
      <p>{tr(current.sub)}</p>
      <span className="tt-domain-detail-link">{tr("View details")} <ArrowUpRight size={19}/></span>
     </div>
     <DomainArt type={current} photo/>
    </Link>
   </div>
   <button type="button" className="tt-domain-arrow tt-domain-next" onClick={()=>select(1)} aria-label={tr("Next website type")}><ArrowRight size={23}/></button>
   <div className="tt-domain-pagination" aria-live={canAuto?"off":"polite"} aria-atomic="true"><span>{String(active+1).padStart(2,"0")}</span><div role="presentation"><i style={{width:((active+1)/total*100)+"%"}}/></div><span>{String(total).padStart(2,"0")}</span><span className="tt-domain-sr">{tr(current.title)}</span></div>
  </div>}
 </section>;
}
