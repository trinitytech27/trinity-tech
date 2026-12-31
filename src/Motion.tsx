import { useEffect } from "react";

/**
 * Lightweight, professional scroll motion.
 *
 * - Elements marked with `data-reveal` fade and rise gently into place the
 *   first time they enter the viewport (one IntersectionObserver for the page).
 * - `data-reveal-stagger` on a parent staggers its `data-reveal` children.
 * - A single passive, rAF-throttled scroll listener drives the reading-progress
 *   bar and the compact header state, so scrolling never does layout work.
 *
 * Everything is disabled for visitors who prefer reduced motion.
 */

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useScrollReveal(routeKey: string) {
  useEffect(() => {
    const root = document.documentElement;
    if (reduceMotion() || !("IntersectionObserver" in window)) {
      root.classList.remove("motion-ready");
      return;
    }
    root.classList.add("motion-ready");

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px 18% 0px", threshold: 0.01 },
    );

    const seen = new WeakSet<Element>();
    const scan = () => {
      document
        .querySelectorAll<HTMLElement>("[data-reveal-stagger]")
        .forEach((group) => {
          const step = Math.min(45, Number(group.dataset.revealStagger) || 45);
          group
            .querySelectorAll<HTMLElement>(":scope > [data-reveal]")
            .forEach((child, i) => {
              child.style.setProperty("--reveal-delay", `${Math.min(i, 3) * step}ms`);
            });
        });
      document.querySelectorAll("[data-reveal]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    };

    scan();
    // Pick up content rendered later (site data fetch, lazy routes, filters).
    let queued = 0;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        scan();
      });
    });
    const main = document.getElementById("main") ?? document.body;
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      if (queued) cancelAnimationFrame(queued);
    };
  }, [routeKey]);
}

export function useScrollState() {
  useEffect(() => {
    const root = document.documentElement;
    const phone = window.matchMedia("(max-width: 768px)");
    let ticking=false, compact=root.classList.contains("is-scrolled");
    let lastY=Math.max(0,window.scrollY), direction=0, travel=0, idleTimer=0, frame=0;
    const reveal=()=>root.classList.remove("tt-header-away");
    const update=()=>{
      ticking=false;
      const y=Math.max(0,window.scrollY), delta=y-lastY;
      lastY=y;
      const max=root.scrollHeight-window.innerHeight;
      const bar=document.querySelector<HTMLElement>(".scroll-progress");
      if(bar)bar.style.transform=`scaleX(${max>0?Math.min(y/max,1):0})`;
      const next=y>24;
      if(next!==compact){compact=next;root.classList.toggle("is-scrolled",compact);}
      if(!phone.matches||y<40){reveal();direction=0;travel=0;return;}
      if(Math.abs(delta)<.5)return;
      const nextDirection=delta>0?1:-1;
      if(nextDirection!==direction){direction=nextDirection;travel=0;}
      travel+=Math.abs(delta);
      if(direction<0&&travel>=6)reveal();
      if(direction>0&&travel>=22&&y>65)root.classList.add("tt-header-away");
      window.clearTimeout(idleTimer);
      idleTimer=window.setTimeout(()=>{reveal();travel=0;direction=0;},260);
    };
    const onScroll=()=>{if(ticking)return;ticking=true;frame=requestAnimationFrame(update);};
    update();
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",onScroll,{passive:true});
    return()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);window.clearTimeout(idleTimer);cancelAnimationFrame(frame);reveal();};
  }, []);
}

export function ScrollProgress() {
  return <div className="scroll-progress" aria-hidden="true" />;
}
