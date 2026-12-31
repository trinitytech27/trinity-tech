import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./scroll";

import { TRINITY_MARK_PATH as T_PATH } from "./trinityMark";

/**
 * The T of the hero logo drawn as a thin light outline. Near the cursor the
 * line swells into a soft, thick glowing band that follows the pointer along
 * the shape and thins out again as it moves away.
 * Drawn in the 645 x 418 box of /brand/trinity-logo.webp, where the T sits
 * 75 px from the left, so it lines up exactly with the logo's wordmark.
 */
export default function TOutline({ area }: { area: React.RefObject<HTMLElement | null> }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    const host = area.current;
    if (!el || !host || prefersReducedMotion()) return;
    const spots = Array.from(el.querySelectorAll<SVGCircleElement>(".tt-to-spot"));
    const target = { x: 322, y: 160, on: 0 };
    const cur = { x: 322, y: 160, on: 0 };
    let raf = 0;
    let running = false;

    const toLocal = (cx: number, cy: number) => {
      const m = el.getScreenCTM();
      if (!m) return null;
      const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
      return { x: p.x, y: p.y };
    };
    const tick = () => {
      cur.x += (target.x - cur.x) * 0.16;
      cur.y += (target.y - cur.y) * 0.16;
      cur.on += (target.on - cur.on) * 0.09;
      for (const s of spots) {
        const r = Number(s.dataset.r) * cur.on;
        s.setAttribute("cx", (cur.x - 75).toFixed(1));
        s.setAttribute("cy", cur.y.toFixed(1));
        s.setAttribute("r", r.toFixed(1));
      }
      const settled =
        Math.abs(target.x - cur.x) < 0.2 && Math.abs(target.y - cur.y) < 0.2 && Math.abs(target.on - cur.on) < 0.004;
      if (settled) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const p = toLocal(e.clientX, e.clientY);
      if (!p) return;
      target.x = p.x;
      target.y = p.y;
      // the swell fades in as the pointer nears the T and out as it leaves
      const dx = Math.max(0, Math.abs(p.x - 322) - 240);
      const dy = Math.max(0, Math.abs(p.y - 165) - 160);
      target.on = Math.max(0, 1 - Math.hypot(dx, dy) / 160);
      if (cur.on < 0.01) {
        cur.x = p.x;
        cur.y = p.y;
      }
      wake();
    };
    const onLeave = () => {
      target.on = 0;
      wake();
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [area]);

  // three swell layers: the thicker the band, the tighter its spot, so the
  // line tapers smoothly from the cursor outwards
  const layers = [
    { w: 9, r: 160, blur: 1.8 },
    { w: 17, r: 112, blur: 2.8 },
    { w: 26, r: 66, blur: 3.6 },
  ];

  return (
    <svg ref={svg} className="tt-to" viewBox="0 0 645 418" aria-hidden="true">
      <defs>
        <radialGradient id="tt-to-fall">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {layers.map((l, i) => (
          <filter key={i} id={`tt-to-soft${i}`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={l.blur} />
          </filter>
        ))}
        {layers.map((l, i) => (
          <mask key={i} id={`tt-to-m${i}`} maskUnits="userSpaceOnUse" x="-120" y="-60" width="760" height="540">
            <circle className="tt-to-spot" data-r={l.r} cx="322" cy="160" r="0" fill="url(#tt-to-fall)" />
          </mask>
        ))}
      </defs>
      <g transform="translate(75 0)" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path className="tt-to-glow" d={T_PATH} />
        <path className="tt-to-line" d={T_PATH} />
        {layers.map((l, i) => (
          <g key={i} mask={`url(#tt-to-m${i})`}>
            <path className="tt-to-swell" d={T_PATH} strokeWidth={l.w} filter={`url(#tt-to-soft${i})`} />
          </g>
        ))}
      </g>
    </svg>
  );
}
