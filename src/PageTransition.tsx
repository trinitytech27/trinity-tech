import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { gsap, prefersReducedMotion, scrollToPageTop } from "./scroll";

/**
 * Page-to-page transition — a glass bubble.
 * Every internal link click is intercepted (capture phase, so it runs before
 * React Router's own Link handler). A glass bubble buds out of the menu item
 * that was clicked (or the click point for other links), swells to fill the
 * window showing the destination's name, the route changes underneath, and
 * the bubble shrinks back into the new page's item on the menu bar.
 * Back/forward buttons and reduced-motion visitors navigate instantly.
 */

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

export const labelFor = (path: string) =>
  PAGE_LABELS[path] ??
  (path.startsWith("/work/")
    ? { title: "Case Study", kicker: "Our Work" }
    : { title: "Trinity Tech", kicker: "Build. Innovate. Transform." });

export default function PageTransition() {
  const navigate = useNavigate();
  const loc = useLocation();
  const overlay = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const [label, setLabel] = useState(labelFor(loc.pathname));
  const locRef = useRef(loc);
  locRef.current = loc;

  // hidden admin entry: 5 quick taps on the T logo open the admin workspace
  const taps = useRef<number[]>([]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const logo = (e.target as HTMLElement | null)?.closest?.(".brand-logo-img, .tt-pt-logo-tap");
      if (logo) {
        const now = Date.now();
        taps.current = [...taps.current.filter((t) => now - t < 2200), now];
        if (taps.current.length >= 5) {
          taps.current = [];
          e.preventDefault();
          e.stopPropagation();
          window.open("/spideyy", "_blank", "noopener");
          return;
        }
        if (taps.current.length > 1) {
          // still tapping: don't restart the page transition each time
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // the liquid menu still needs the click to play its drop and icon animation
      const keepBubbling = !!a.closest(".nimbus-nav");
      const current = locRef.current;
      const to = url.pathname + url.search + url.hash;
      // same page: Home / logo on the home page (or any page link to itself)
      // glides back to the top instead of doing nothing
      if (url.pathname === current.pathname && url.search === current.search) {
        if (url.hash) return;
        e.preventDefault();
        if (!keepBubbling) e.stopPropagation();
        scrollToPageTop();
        return;
      }
      if (url.pathname.startsWith("/api")) return;

      e.preventDefault();
      if (!keepBubbling) e.stopPropagation();
      go(to, url.pathname, e.clientX, e.clientY, a);
    };

    // where the bubble buds from / returns to: the menu item (or the call to
    // action) for that page, else the given point
    const spotFor = (path: string, el?: Element | null) => {
      const target =
        el?.closest(".nimbus-nav a.nimbus-item, .nav-cta-btn") ??
        (path === "/project"
          ? document.querySelector(".scrapbook-header .nav-cta-btn")
          : document.querySelector(`.scrapbook-header a.nimbus-item[href="${path}"]`));
      if (!target) return null;
      const r = target.getBoundingClientRect();
      if (!r.width) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.height / 2 };
    };

    const go = (to: string, path: string, x: number, y: number, from?: Element) => {
      if (busy.current) return;
      const el = overlay.current;
      const rim = ring.current;
      if (!el || !rim || prefersReducedMotion()) {
        navigate(to);
        return;
      }
      busy.current = true;
      // the bubble carries the destination's own surroundings: the pink
      // mountain for Home, the dark gold space of the inner pages
      el.dataset.env = path === "/" ? "home" : "space";
      rim.dataset.env = el.dataset.env;
      // render the destination name before animating its letters
      flushSync(() => setLabel(labelFor(path)));
      window.dispatchEvent(new Event("tt:warp"));

      const W = window.innerWidth;
      const H = window.innerHeight;
      const start = spotFor(path, from) ?? { x: x || W / 2, y: y || H / 2, r: 0 };
      const cover = Math.hypot(Math.max(start.x, W - start.x), Math.max(start.y, H - start.y)) + 40;
      const b = { ...start };
      const draw = () => {
        el.style.clipPath = `circle(${b.r.toFixed(1)}px at ${b.x.toFixed(1)}px ${b.y.toFixed(1)}px)`;
        const d = Math.max(0, b.r * 2);
        rim.style.width = rim.style.height = d.toFixed(1) + "px";
        rim.style.transform = `translate(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px)`;
      };

      const title = el.querySelectorAll(".tt-pt-title span");
      const meta = el.querySelectorAll(".tt-pt-kicker, .tt-pt-mark, .tt-pt-line");
      gsap.killTweensOf([b, title, meta, rim]);
      gsap.set([el, rim], { visibility: "visible", opacity: 1 });
      gsap.set(title, { yPercent: 110, opacity: 0 });
      gsap.set(meta, { opacity: 0, y: 12 });
      draw();

      // 1 — one unbroken swell from the menu item to the whole window
      const grow = gsap.timeline({ onComplete: () => swap() });
      grow
        .to(b, { r: cover, duration: 0.78, ease: "power2.inOut", onUpdate: draw })
        .to(title, { yPercent: 0, opacity: 1, duration: 0.45, stagger: 0.025, ease: "power3.out" }, 0.38)
        .to(meta, { opacity: 1, y: 0, duration: 0.35, stagger: 0.05, ease: "power2.out" }, 0.42);

      // 2 — change the page under the full bubble, let it paint, then
      // 3 — shrink straight back into the new page's menu item, no pause
      const swap = () => {
        navigate(to);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const end = spotFor(path) ?? { x: W / 2, y: H * 0.4, r: 0 };
            gsap
              .timeline({
                onComplete: () => {
                  gsap.set([el, rim], { visibility: "hidden" });
                  busy.current = false;
                },
              })
              .to(title, { yPercent: -110, opacity: 0, duration: 0.32, stagger: 0.015, ease: "power2.in" }, 0)
              .to(meta, { opacity: 0, duration: 0.22, ease: "power1.in" }, 0)
              .to(b, { r: end.r, x: end.x, y: end.y, duration: 0.82, ease: "power3.inOut", onUpdate: draw }, 0.06)
              .to(rim, { opacity: 0, duration: 0.18, ease: "power1.out" }, 0.74);
          }),
        );
      };
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);

  return (
    <>
    <span ref={ring} className="tt-pt-ring" aria-hidden="true" />
    <div ref={overlay} className="tt-pt" aria-hidden="true">
      <div className="tt-pt-inner">
        <img className="tt-pt-mark" src="/brand/trinity-emblem.webp" alt="" width={96} height={66} />
        <span className="tt-pt-kicker">{label.kicker}</span>
        <h2 className="tt-pt-title">
          {label.title.split("").map((ch, i) => (
            <span key={i}>{ch === " " ? " " : ch}</span>
          ))}
        </h2>
        <span className="tt-pt-line" />
      </div>
    </div>
    </>
  );
}
