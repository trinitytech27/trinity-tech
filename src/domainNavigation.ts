/**
 * Per-history-entry memory for the homepage domain selector. Keep it in the
 * current app session only, not cookies or persistent browser storage.
 */
export type DomainPosition = {
 active: number;
 grid: boolean;
 domain: string;
 top: number;
 scrollY: number;
};
const positions = new Map<string, DomainPosition>();

export function rememberDomainPosition(key: string, value: DomainPosition) {
 positions.delete(key);
 positions.set(key,value);
 if(positions.size>16) {
  const oldest=positions.keys().next().value;
  if(oldest!==undefined)positions.delete(oldest);
 }
}
export function getDomainPosition(key: string) { return positions.get(key); }

/** Measure the real layout, not a card's hover transform or the grid's entrance
 * animation. Those visual transforms settle after the first restore frame. */
export function domainLayoutTop(element: HTMLElement) {
 const section=element.closest<HTMLElement>(".tt-domain-preview");
 if(section) {
  let node:HTMLElement|null=element,offset=0;
  while(node&&node!==section) {
   offset+=node.offsetTop;
   node=node.offsetParent as HTMLElement|null;
   if(node)offset+=node.clientTop;
  }
  if(node===section)return section.getBoundingClientRect().top+offset;
 }
 return element.getBoundingClientRect().top;
}

export function restoreDomainPosition(value: DomainPosition) {
 const selector=value.grid?".tt-domain-grid-card":".tt-domain-slide";
 const anchor=Array.from(document.querySelectorAll<HTMLElement>(selector)).find(el=>el.dataset.domain===value.domain);
 const top=anchor?window.scrollY+domainLayoutTop(anchor)-value.top:value.scrollY;
 const limit=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 window.scrollTo({top:Math.min(limit,Math.max(0,top)),left:0,behavior:"instant" as ScrollBehavior});
}

/** A deliberate horizontal swipe changes one card, while vertical scrolling and taps do not. */
export function domainSwipeDirection(dx: number, dy: number): -1 | 0 | 1 {
 return Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3
  ? dx < 0 ? 1 : -1
  : 0;
}
