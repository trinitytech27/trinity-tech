import {useLayoutEffect, type RefObject} from "react";

export type FrostRect = Pick<DOMRect,"left"|"top"|"width"|"height">;

// Same 1672:941 continuous Earth artwork used by the page. Overscan keeps
// the blur kernel inside the source; only the backdrop is blurred.
export function earthTileCrop(tile:FrostRect,earth:FrostRect,verticalAnchor:number,pad=12){
 const w=Math.max(earth.width,earth.height*1672/941),h=w*941/1672;
 const x=earth.left-tile.left+pad,y=earth.top-tile.top+pad;
 return {
  size:`${earth.width}px ${earth.height}px, ${w}px ${h}px`,
  position:`${x}px ${y}px, ${x+(earth.width-w)/2}px ${y+(earth.height-h)*verticalAnchor}px`
 };
}

// Chromium can omit the fixed negative-z Earth from native backdrop-filter.
// A clipped copy of the same viewport crop frosts compact cards, not text
// or icon glyphs. Only active/near-screen tiles are updated; one RAF per event.
export function useEarthTileFrost(root:RefObject<HTMLElement>,selector:string,enabled:boolean){
 useLayoutEffect(()=>{
  if(!enabled)return;
  const host=root.current,earth=document.querySelector<HTMLElement>(".tt-global-earth");
  if(!host||!earth)return;
  const tiles=Array.from(host.querySelectorAll<HTMLElement>(selector));
  if(!tiles.length)return;
  let frame=0;
  const align=()=>{
   frame=0;
   const e=earth.getBoundingClientRect(),style=getComputedStyle(earth);
   if(!e.width||!e.height)return;
   const pos=style.backgroundPositionY.split(",").at(-1)?.trim();
   const n=pos?.endsWith("%")?parseFloat(pos)/100:0.78;
   const anchor=Number.isFinite(n)?n:0.78;
   for(const tile of tiles){
    const r=tile.getBoundingClientRect();
    if(!r.width||r.bottom<-160||r.top>window.innerHeight+160)continue;
    const crop=earthTileCrop(r,e,anchor);
    tile.style.setProperty("--tt-tile-frost-size",crop.size);
    tile.style.setProperty("--tt-tile-frost-position",crop.position);
    tile.style.setProperty("--tt-tile-frost-image",style.backgroundImage);
    tile.classList.add("tt-tile-frost-aligned");
   }
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(align)};
  const resize=new ResizeObserver(schedule);resize.observe(host);resize.observe(earth);
  const theme=new MutationObserver(schedule);theme.observe(document.documentElement,{attributes:true,attributeFilter:["data-earth-phase"]});
  window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule,{passive:true});
  host.addEventListener("animationend",schedule);host.addEventListener("transitionend",schedule);
  schedule();
  return()=>{
   if(frame)cancelAnimationFrame(frame);resize.disconnect();theme.disconnect();
   window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);
   host.removeEventListener("animationend",schedule);host.removeEventListener("transitionend",schedule);
   for(const tile of tiles){tile.classList.remove("tt-tile-frost-aligned");for(const key of ["size","position","image"])tile.style.removeProperty("--tt-tile-frost-"+key)}
  };
 },[root,selector,enabled]);
}
