import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Briefcase, House, Layers, Radar, Send, Users, Menu, X, Rocket } from "lucide-react";
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar";
import { useT } from "../locale";
import { requestPageTransition } from "../PageTransition";
import { useChat } from "../chat-context";
import { LanguageMenu, PrivacyPreferencesLink } from "../ThemeControl";
import "./site-nav.css";
const icon=(C:typeof House)=><C size={18} strokeWidth={1.8} aria-hidden="true"/>;
const ROUTES:(LiquidNavItem & {href:string})[]=[
 {label:"Home",href:"/",icon:icon(House),fx:"glow"},
 {label:"Work",href:"/work",icon:icon(Briefcase),fx:"pop"},
 {label:"Services",href:"/services",icon:icon(Layers),fx:"spin"},
 {label:"Track",href:"/track",icon:icon(Radar),fx:"drop"},
 {label:"Contact",href:"/contact",icon:icon(Send),fx:"plane"},
 {label:"About",href:"/about",icon:icon(Users),fx:"wave"}
];
const mobileQuery="(max-width: 768px)";
function subscribe(cb:()=>void){const m=matchMedia(mobileQuery);m.addEventListener("change",cb);return()=>m.removeEventListener("change",cb)}
function useMobile(){return useSyncExternalStore(subscribe,()=>matchMedia(mobileQuery).matches,()=>false)}
function activeIndex(path:string){return ROUTES.findIndex(r=>r.href==="/"?path==="/":path===r.href||path.startsWith(r.href+"/"))}

function MobileDock(){
 const tr=useT(),{pathname}=useLocation();
 const {setFloatingOpen}=useChat();
 const entries:LiquidNavItem[]=[
  {label:tr("Home"),href:"/",icon:<House size={20} strokeWidth={1.85}/>,fx:"glow"},
  {label:tr("Track"),href:"/track",icon:<Radar size={20} strokeWidth={1.85}/>,fx:"drop"},
  {label:tr("Contact"),href:"/contact",icon:<Send size={20} strokeWidth={1.85}/>,fx:"plane"},
  {label:tr("Start"),href:"/project",icon:<Rocket size={20} strokeWidth={1.85}/>,fx:"pop"},
 ];
 const selected=entries.findIndex(e=>e.href===pathname);
 const onChange=(_:number,item:LiquidNavItem)=>{setFloatingOpen(false);if(item.href)requestPageTransition(item.href,document.querySelector(`.tt-liquid-dock a[href="${item.href}"]`))};
 useEffect(()=>{setFloatingOpen(false)},[pathname,setFloatingOpen]);
 return <>
  <div className="tt-mobile-dock-spacer" aria-hidden="true"/>
  <LiquidNavbar dock routeControl economy tone="dark" compact={false} className="tt-mobile-nav tt-mobile-dock tt-liquid-dock" items={entries} active={selected} onChange={onChange}/>
 </>;
}

function MobileNavigation({assistantEnabled}:{assistantEnabled:boolean}){
 const tr=useT(),{pathname}=useLocation(),[open,setOpen]=useState(false);
 const {floatingOpen,setFloatingOpen}=useChat();
 const menuRef=useRef<HTMLButtonElement>(null),closeRef=useRef<HTMLButtonElement>(null),drawerRef=useRef<HTMLElement>(null);
 const close=()=>{setOpen(false);requestAnimationFrame(()=>menuRef.current?.focus())};
 useEffect(()=>{setOpen(false)},[pathname]);
 useEffect(()=>{
  if(!open)return;
  const previous=document.body.style.overflow;
  document.body.style.overflow="hidden";
  requestAnimationFrame(()=>closeRef.current?.focus());
  const key=(e:KeyboardEvent)=>{
   if(e.key==="Escape"){e.preventDefault();close()}
   if(e.key==="Tab"){
    const items=[...drawerRef.current?.querySelectorAll<HTMLElement>("a[href],button,select")||[]].filter(el=>!el.hasAttribute("disabled"));
    if(!items.length)return;
    if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus()}
    else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus()}
   }
  };
  window.addEventListener("keydown",key);
  return()=>{document.body.style.overflow=previous;window.removeEventListener("keydown",key)};
 },[open]);
 return <>
  <button ref={menuRef} className="tt-mobile-top-menu" type="button" aria-expanded={open} aria-controls="tt-mobile-drawer" aria-label={tr("Menu")} onClick={()=>{setFloatingOpen(false);setOpen(true)}}><Menu size={24} strokeWidth={1.65}/></button>
  <button className={"tt-mobile-top-ai"+(floatingOpen?" is-open":"")} type="button" aria-expanded={floatingOpen} aria-controls="tt-spideyy-chat" aria-label={tr("Ask AI")} title="Ask Spideyy" disabled={!assistantEnabled} onClick={()=>{setOpen(false);setFloatingOpen(!floatingOpen)}}><img src="/brand/spideyy.svg" alt="" /></button>
  {open&&createPortal(<div className="tt-mobile-drawer-shell">
   <button className="tt-mobile-drawer-shade" aria-label={tr("Close menu")} onClick={close}/>
   <aside ref={drawerRef} className="tt-mobile-drawer" id="tt-mobile-drawer" role="dialog" aria-modal="true" aria-label={tr("Main navigation")}>
    <div className="tt-mobile-drawer-head"><a href="/" onClick={close} className="tt-mobile-drawer-brand"><img src="/brand/trinity-emblem.svg" alt="" width={40} height={38}/><span>TRINITY TECH<small>DESIGN · BUILD · GROW</small></span></a><button ref={closeRef} className="tt-mobile-close" type="button" aria-label={tr("Close menu")} onClick={close}><X size={22}/></button></div>
    <nav aria-label={tr("Main navigation")} className="tt-mobile-drawer-links">{ROUTES.map(r=><NavLink key={r.href} to={r.href} end={r.href==="/"} onClick={close}>{r.icon}<span>{tr(r.label)}</span><ArrowRight size={16}/></NavLink>)}</nav>
    <NavLink className="tt-mobile-drawer-cta" to="/project" onClick={close}>{tr("Start a Project")}<ArrowRight size={17}/></NavLink>
    <div className="tt-mobile-drawer-preferences" onClick={e=>{if((e.target as Element).closest(".tt-footer-pref"))setOpen(false)}}><LanguageMenu/><PrivacyPreferencesLink/></div>
   </aside>
  </div>,document.body)}
 </>;
}

function DesktopNavigation(){
 const tr=useT();const {pathname}=useLocation();const active=useMemo(()=>activeIndex(pathname),[pathname]);
 const onChange=(_:number,item:LiquidNavItem)=>{if(item.href)requestPageTransition(item.href,document.querySelector(`a.nimbus-item[href="${item.href}"]`))};
 return <div className="tt-lnav" data-idle={active<0?"":undefined}>
  <span className="tt-lnav-pill"><LiquidNavbar tone="dark" economy routeControl compact={false} items={ROUTES.map(r=>({...r,label:tr(r.label)}))} active={active} onChange={onChange}/></span>
  <NavLink to="/project" className="nav-cta-btn" aria-label={tr("Start a Project")}><span className="tt-lnav-cta-full">{tr("Start a Project")}</span><span className="tt-lnav-cta-short">{tr("Start")}</span><ArrowRight size={15}/></NavLink>
 </div>
}
export default function SiteNav({placement="header",assistantEnabled=true}:{placement?:"header"|"bottom";assistantEnabled?:boolean}){const mobile=useMobile();return placement==="bottom"?(mobile?<MobileDock/>:null):(mobile?<MobileNavigation assistantEnabled={assistantEnabled}/>:<DesktopNavigation/>)}
