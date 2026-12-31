import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Phase = "day" | "dusk" | "night";
export type Language = "en" | "te" | "de";
type Consent = { preferences: boolean; location: boolean };
const CONSENT = "tt-privacy-v1";
const VISIT_CONSENT = "tt-privacy-visit-v1";
function hasVisitConsent(): boolean {
  try { return sessionStorage.getItem(VISIT_CONSENT) === "1"; } catch { return false; }
}
const LANG = "tt-language";
const listen = (event: string, callback: () => void) => {
  window.addEventListener(event, callback);
  return () => window.removeEventListener(event, callback);
};
function readConsent(): Consent | null {
  try { return JSON.parse(localStorage.getItem(CONSENT) || "null"); } catch { return null; }
}
function browserLanguage(): Language {
  if (typeof navigator === "undefined") return "en";
  for (const item of navigator.languages || [navigator.language]) {
    const lang = item.toLowerCase().split("-")[0];
    if (lang === "en" || lang === "te" || lang === "de") return lang;
  }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return /Europe\/(Berlin|Vienna|Zurich)/.test(zone) ? "de" : "en";
}
function getLanguage(): Language {
  try {
    const saved = readConsent()?.preferences ? localStorage.getItem(LANG) : null;
    if (saved === "en" || saved === "te" || saved === "de") return saved;
  } catch {}
  return browserLanguage();
}
let currentLanguage: Language | undefined;
export function useLanguage() {
  return useSyncExternalStore<Language>(cb => listen("tt:language", cb), () => currentLanguage ?? (currentLanguage = getLanguage()), () => "en");
}
export function changeLanguage(value: Language) {
  currentLanguage = value;
  try { if (readConsent()?.preferences) localStorage.setItem(LANG, value); } catch {}
  window.dispatchEvent(new Event("tt:language"));
}
export function clockPhase(date = new Date()): Phase {
  const hour = date.getHours() + date.getMinutes() / 60;
  return hour >= 6.5 && hour < 17.5 ? "day" : hour >= 5 && hour < 6.5 || hour >= 17.5 && hour < 19 ? "dusk" : "night";
}
export function solarPhase(date: Date, latitude: number, longitude: number): Phase {
  const dayOfYear = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000) + 1;
  const utc = date.getUTCHours() + date.getUTCMinutes() / 60;
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (utc - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868*Math.cos(gamma)-0.032077*Math.sin(gamma)-0.014615*Math.cos(2*gamma)-0.040849*Math.sin(2*gamma));
  const decl = 0.006918-0.399912*Math.cos(gamma)+0.070257*Math.sin(gamma)-0.006758*Math.cos(2*gamma)+0.000907*Math.sin(2*gamma)-0.002697*Math.cos(3*gamma)+0.00148*Math.sin(3*gamma);
  const minutes = ((utc*60+eq+4*longitude)%1440+1440)%1440;
  const angle = (minutes/4-180)*Math.PI/180;
  const lat = latitude*Math.PI/180;
  const elevation = Math.asin(Math.max(-1,Math.min(1,Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(angle))))*180/Math.PI;
  return elevation >= 5 ? "day" : elevation > -6 ? "dusk" : "night";
}
function applyEarthPhase(phase: Phase) {
  const root = document.documentElement;
  root.dataset.earthPhase = phase;
  root.dataset.earthMode = "auto";
  const image = `/brand/cosmic-earth-${phase}.webp`;
  root.style.setProperty("--earth-image", `url("${image}")`);
  document.querySelectorAll<HTMLImageElement>("[data-earth-image]").forEach(el => {
    if (el.getAttribute("src") !== image) { el.src = image; el.srcset = ""; }
  });
}
const cookieCopy = {
 en: {title:"Cookies & privacy",body:"Essential storage keeps forms secure. Accept All remembers your language and lets the browser ask for location for sunrise and sunset. Location stays on your device; Essential Only uses local time.",loc:"Allow precise location for Earth lighting",accept:"Accept All",reject:"Essential Only",settings:"Privacy settings",close:"Close",privacy:"Privacy policy"},
 te: {title:"కుకీలు & గోప్యత",body:"ఫారమ్‌ల భద్రత కోసం అవసరమైన నిల్వను వాడుతాం. అన్నీ అంగీకరిస్తే భాషను గుర్తుంచుకుని సూర్యోదయం, సూర్యాస్తమయం కోసం స్థానం అనుమతి అడుగుతుంది. స్థానం మీ పరికరంలోనే ఉంటుంది; అవసరమైనవి మాత్రమే ఎంచుకుంటే స్థానిక సమయాన్ని వాడుతాం.",loc:"భూమి వెలుతురు కోసం ఖచ్చితమైన స్థానాన్ని అనుమతించండి",accept:"అన్నీ అనుమతించండి",reject:"అవసరమైనవి మాత్రమే",settings:"గోప్యత సెట్టింగ్‌లు",close:"మూసివేయండి",privacy:"గోప్యతా విధానం"},
 de: {title:"Cookies & Datenschutz",body:"Notwendiger Speicher schützt Formulare. Alle akzeptieren merkt die Sprache und erlaubt eine Standortabfrage für Sonnenauf- und -untergang. Der Standort bleibt auf Ihrem Gerät; nur notwendige nutzt Ortszeit.",loc:"Genauen Standort für die Erdbeleuchtung zulassen",accept:"Alle akzeptieren",reject:"Nur notwendige",settings:"Datenschutz-Einstellungen",close:"Schließen",privacy:"Datenschutzrichtlinie"}
};
export function PrivacyPreferencesLink() {
 const lang=useLanguage();
 return <button className="tt-footer-pref" type="button" onClick={()=>window.dispatchEvent(new Event("tt:privacy-open"))}>{cookieCopy[lang].settings}</button>;
}
export function LanguageMenu() {
 const lang=useLanguage();
 return <label className="tt-language-menu"><span>{lang==="de"?"Sprache":lang==="te"?"భాష":"Language"}</span>
 <select aria-label="Website language" value={lang} onChange={e=>changeLanguage(e.target.value as Language)}>
 <option value="en">English</option><option value="te">తెలుగు</option><option value="de">Deutsch</option>
 </select></label>;
}
export default function ThemeControl() {
 const [consent,setConsent]=useState<Consent|null>(readConsent);
 const [open,setOpen]=useState(()=>!hasVisitConsent());
 const dialogRef=useRef<HTMLElement>(null);
 const showPrompt=open||!consent;

 const [coordinates,setCoordinates]=useState<{latitude:number;longitude:number}|null>(null);
 const [status,setStatus]=useState("");
 const lang=useLanguage(), copy=cookieCopy[lang];
 function locate() {
   if(!navigator.geolocation) return;
   navigator.geolocation.getCurrentPosition(({coords})=> {setCoordinates({latitude:coords.latitude,longitude:coords.longitude});setStatus("");},()=>{setCoordinates(null);setStatus(lang==="de"?"Ortszeit wird verwendet.":lang==="te"?"స్థానిక సమయం ఉపయోగిస్తున్నాము.":"Using your local time.");},{maximumAge:300000,timeout:10000,enableHighAccuracy:false});
 }
 useEffect(()=>{
   const onOpen=()=>{setOpen(true);};
   return listen("tt:privacy-open", onOpen);
 },[]);
 useEffect(()=>{
   if(hasVisitConsent() && consent?.location && navigator.permissions) navigator.permissions.query({name:"geolocation"}).then(p=>{if(p.state==="granted")locate();}).catch(()=>{});
 },[]);
 useEffect(()=>{
   document.documentElement.lang=lang;
   document.documentElement.dataset.locale=lang;
 },[lang]);
 useEffect(()=>{
   const update=()=>applyEarthPhase(coordinates?solarPhase(new Date(),coordinates.latitude,coordinates.longitude):clockPhase());
   update();
   const observer=new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes).some(n=>n instanceof Element&&(n.matches("[data-earth-image]")||n.querySelector("[data-earth-image]")))))update();});
   observer.observe(document.body,{childList:true,subtree:true});
   const timer=window.setInterval(update,60000);
   const onVis=()=>{if(!document.hidden)update();};document.addEventListener("visibilitychange",onVis);
   return()=>{clearInterval(timer);observer.disconnect();document.removeEventListener("visibilitychange",onVis);};
 },[coordinates]);
 useEffect(()=>{
   const head=document.querySelector<HTMLElement>(".scrapbook-header");
   if(!head)return;
   const sync=()=>document.documentElement.style.setProperty("--tt-nav-h",`${Math.ceil(head.getBoundingClientRect().height)}px`);
   sync();const ro=new ResizeObserver(sync);ro.observe(head);return()=>ro.disconnect();
 },[]);
 function save(preferences:boolean) {
   const next={preferences,location:preferences};
   try{localStorage.setItem(CONSENT,JSON.stringify(next));if(preferences)localStorage.setItem(LANG,lang);else localStorage.removeItem(LANG);localStorage.removeItem("tt-earth-theme");}catch{}
   try{sessionStorage.setItem(VISIT_CONSENT,"1");}catch{}
   setConsent(next);setOpen(false);
   if(next.location)locate();else{setCoordinates(null);setStatus("");}
 }
 useEffect(()=>{
   if(!showPrompt)return;
   const root=document.documentElement;
   root.classList.add("tt-cookie-visible");
   const previous=document.activeElement as HTMLElement|null;
   let attempts=0;
   const focusWhenReady=()=>{
     if(!dialogRef.current?.closest("[inert]")){
       dialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
       window.clearInterval(timer);
     }else if(++attempts>35)window.clearInterval(timer);
   };
   const timer=window.setInterval(focusWhenReady,100);
   function trap(e:KeyboardEvent){
     if(e.key!=="Tab"||!dialogRef.current||dialogRef.current.closest("[inert]"))return;
     const items=Array.from(dialogRef.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"));
     if(!items.length)return;
     const first=items[0],last=items[items.length-1];
     if(!items.includes(document.activeElement as HTMLElement)){e.preventDefault();(e.shiftKey?last:first).focus();}
     else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
     else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
   }
   window.addEventListener("keydown",trap);
   return()=>{window.clearInterval(timer);window.removeEventListener("keydown",trap);root.classList.remove("tt-cookie-visible");if(previous?.isConnected&&!previous.closest("[inert]"))previous.focus({preventScroll:true});};
 },[showPrompt]);
 if(!showPrompt)return null;
 return <><div className="tt-cookie-overlay" aria-hidden="true"/><aside ref={dialogRef} className="tt-privacy-banner" role="dialog" aria-modal="true" aria-label={copy.title}>
   <div className="tt-privacy-copy"><strong>{copy.title}</strong><p>{copy.body} <a href="/privacy">{copy.privacy}</a></p>
    {status&&<small>{status}</small>}
   </div>
   <div className="tt-privacy-actions"><button type="button" onClick={()=>save(false)}>{copy.reject}</button><button type="button" className="primary" onClick={()=>save(true)}>{copy.accept}</button></div>
 </aside></>;
}
