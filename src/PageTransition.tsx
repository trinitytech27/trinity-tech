import { useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { prefersReducedMotion, scrollToPageTop } from "./scroll";

export const PAGE_LABELS: Record<string, { title: string; kicker: string }> = {
  "/": { title: "Trinity Tech", kicker: "Home" },
  "/work": { title: "Our Work", kicker: "Live demo projects" },
  "/services": { title: "Services", kicker: "What we do" },
  "/about": { title: "About Us", kicker: "The people behind the vision" },
  "/project": { title: "Start a Project", kicker: "Project booking" },
  "/contact": { title: "Contact", kicker: "Let's talk" },
  "/track": { title: "Track Project", kicker: "Your project status" },
  "/privacy": { title: "Privacy", kicker: "Your information" },
};
export const labelFor = (path: string) => PAGE_LABELS[path] ??
  (path.startsWith("/work/") ? { title: "Case Study", kicker: "Our Work" } :
    { title: "Trinity Tech", kicker: "Design. Build. Grow." });

type Point = { x: number; y: number };
type TransitionRequest = { to: string; point?: Point; state?: unknown };
const noTransition = (path: string) => /^\/(?:about\/|api(?:\/|$)|admin(?:\/|$)|spideyy(?:\/|$))/.test(path);
export function requestPageTransition(to: string, source?: Element | null, state?: unknown) {
  const r=source?.getBoundingClientRect();
  window.dispatchEvent(new CustomEvent<TransitionRequest>("tt:page-navigation",{
    detail:{to,state,point:r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:undefined}
  }));
}
export default function PageTransition(){
  const navigate=useNavigate(),loc=useLocation(),kind=useNavigationType();
  const navigateRef=useRef(navigate);navigateRef.current=navigate;
  const locRef=useRef(loc);locRef.current=loc;

  const transition=useRef<ViewTransition|null>(null);
  const commitWait=useRef<(()=>void)|null>(null);
  const busy=useRef(false),lastKey=useRef(loc.key),previousPath=useRef(loc.pathname);
  const taps=useRef<number[]>([]);
  const play=useRef<(point?:Point,swap?:()=>void)=>void>(()=>{});
  useLayoutEffect(()=>{
    if(busy.current){
      document.querySelector<HTMLElement>(".route-view")?.setAttribute("data-cinematic-arrival","");
      const resolve=commitWait.current;commitWait.current=null;resolve?.();
    }
  },[loc.key]);
  useEffect(()=>{
    let disposed=false;
    let arrival:Animation|null=null;
    let pending:TransitionRequest|null=null;
    const root=document.documentElement;
    const reset=()=>{
      if(disposed)return;
      transition.current=null;
      root.classList.remove("tt-cinematic-route");
      busy.current=false;
      const next=pending;pending=null;
      if(next)go(next.to,next.point,next.state);
    };
    const markArrival=()=>{document.querySelector<HTMLElement>(".route-view")?.setAttribute("data-cinematic-arrival","")};
    const fallback=(swap?:()=>void)=>{
      const animate=()=>{
        if(disposed)return;
        markArrival();
        // Opacity only; transforms would change pinned-section positioning.
        const route=document.querySelector<HTMLElement>(".route-view");
        if(!route||prefersReducedMotion()){reset();return}
        arrival=route.animate([{opacity:.72},{opacity:1}],{
          duration:1050,easing:"cubic-bezier(.25,.7,.25,1)"
        });
        arrival.finished.then(reset,reset);
      };
      if(!swap){animate();return}
      new Promise<void>((resolve)=>{
        commitWait.current=resolve;
        flushSync(()=>swap());
        window.setTimeout(()=>{if(commitWait.current===resolve){commitWait.current=null;resolve()}},180);
      }).then(animate);
    };
    const opening=(_point?:Point,swap?:()=>void)=>{
      if(busy.current)return;
      if(prefersReducedMotion()){swap?.();return}
      busy.current=true;
      if(!swap||typeof document.startViewTransition!=="function"||
         !CSS.supports("mask-image","linear-gradient(90deg,transparent,black)")){
        fallback(swap);return;
      }
      // Capture the outgoing and actual incoming pages once. The browser
      // composites a cinematic camera drift and a layered optical sweep;
      // no per-frame JS, artificial background or second closing animation.
      root.classList.add("tt-cinematic-route");
      let didSwap=false;
      try{
        const vt=document.startViewTransition(()=>new Promise<void>((resolve)=>{
          commitWait.current=resolve;
          flushSync(()=>swap());didSwap=true;
          window.setTimeout(()=>{if(commitWait.current===resolve){commitWait.current=null;resolve()}},180);
        }));
        transition.current=vt;
        vt.finished.then(reset,reset);
      }catch{
        root.classList.remove("tt-cinematic-route");
        fallback(didSwap?undefined:swap);
      }
    };
    play.current=opening;
    const go=(to:string,point?:Point,state?:unknown)=>{
      const url=new URL(to,location.href);
      if(busy.current){pending={to,point,state};return}
      if(url.pathname===locRef.current.pathname&&url.search===locRef.current.search&&!url.hash){scrollToPageTop();return}
      if(noTransition(url.pathname)||noTransition(locRef.current.pathname)){navigateRef.current(to,{state});return}
      opening(point,()=>navigateRef.current(to,{state}));
    };

    const onRequest=(e:Event)=>{const {to,point,state}=(e as CustomEvent<TransitionRequest>).detail;go(to,point,state)};
    const onClick=(e:MouseEvent)=>{
      const target=e.target as HTMLElement|null;
      // Native transitions can temporarily hit-test the document root.
      // Preserve a second click on the visible navigation while animating.
      if(busy.current&&(target===document.documentElement||target===document.body)&&
         e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
        const link=[...document.querySelectorAll<HTMLAnchorElement>(".nimbus-nav[data-route-control] a[href],.nav-cta-btn,.scrapbook-header .brand")].find(a=>{
          const r=a.getBoundingClientRect();
          return r.width>0&&r.height>0&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
        });
        const to=link?.getAttribute("href");
        if(to){e.preventDefault();go(to,{x:e.clientX,y:e.clientY});return;}
      }
      const dock=target?.closest<HTMLElement>(".tt-liquid-dock, .nimbus-nav");
      if(dock&&performance.now()<Number(dock.dataset.suppressClick??0)){e.preventDefault();e.stopPropagation();return}
      const logo=target?.closest?.(".brand-logo-img, .tt-pt-logo-tap");
      if(logo&&innerWidth>768){
        const now=Date.now();taps.current=[...taps.current.filter(t=>now-t<2200),now];
        if(taps.current.length>=5){taps.current=[];e.preventDefault();e.stopPropagation();window.open("/spideyy","_blank","noopener");return}
        if(taps.current.length>1){e.preventDefault();e.stopPropagation();return}
      }
      if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      const a=target?.closest?.("a");
      if(!a||(a.target&&a.target!=="_self")||a.hasAttribute("download"))return;
      const href=a.getAttribute("href");
      if(!href||href.startsWith("#")||href.startsWith("mailto:")||href.startsWith("tel:"))return;
      let url:URL;try{url=new URL(href,location.href)}catch{return}
      if(url.origin!==location.origin||noTransition(url.pathname)||noTransition(locRef.current.pathname))return;
      if(url.pathname===locRef.current.pathname&&url.search===locRef.current.search&&url.hash)return;
      if(a.hasAttribute("data-domain-origin")||a.closest(".nimbus-nav[data-route-control]"))return;
      const r=a.getBoundingClientRect(),point={x:r.width?r.left+r.width/2:e.clientX,y:r.height?r.top+r.height/2:e.clientY};
      e.preventDefault();if(!a.closest(".nimbus-nav, .tt-mobile-drawer, .tt-mobile-nav"))e.stopPropagation();
      go(url.pathname+url.search+url.hash,point);
    };
    document.addEventListener("click",onClick,true);window.addEventListener("tt:page-navigation",onRequest);
    return()=>{document.removeEventListener("click",onClick,true);window.removeEventListener("tt:page-navigation",onRequest);disposed=true;pending=null;arrival?.cancel();transition.current?.skipTransition();root.classList.remove("tt-cinematic-route");busy.current=false};
  },[]);
  useEffect(()=>{
    if(lastKey.current===loc.key)return;
    lastKey.current=loc.key;const from=previousPath.current;previousPath.current=loc.pathname;
    if(!busy.current&&kind!=="POP"&&!noTransition(loc.pathname)&&!noTransition(from))play.current(undefined);
  },[loc.key,loc.pathname,kind]);
  return null;
}
