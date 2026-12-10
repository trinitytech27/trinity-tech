import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./scroll";

/** The Trinity T traced from /brand/trinity-emblem.png (490 x 337 px). */
const T_PATH =
  "M394.2 69.0 L390.2 69.0 L381.8 70.0 L374.0 70.0 L367.5 71.0 L362.5 71.0 L356.0 72.0 L351.8 72.0 L346.0 72.8 L339.8 73.0 L334.0 74.0 L329.2 74.0 L322.8 75.0 L317.8 75.0 L315.8 75.5 L313.2 75.5 L310.5 76.0 L305.8 76.0 L300.0 77.0 L297.0 77.0 L291.5 79.0 L287.8 81.2 L285.5 83.0 L281.8 86.8 L280.2 88.8 L278.2 92.8 L277.0 98.2 L277.0 109.2 L276.8 109.5 L277.0 110.0 L276.8 110.5 L276.8 165.2 L277.0 165.5 L276.8 213.0 L277.2 214.5 L278.2 211.0 L278.8 205.8 L279.5 203.0 L280.8 194.2 L281.5 192.0 L281.8 188.5 L282.8 185.2 L282.8 183.0 L283.8 180.5 L283.8 178.2 L284.8 175.2 L284.8 173.5 L285.8 170.5 L285.8 168.8 L286.5 167.0 L286.8 164.5 L287.8 162.2 L287.8 160.8 L288.8 158.5 L288.8 157.2 L289.8 154.8 L292.0 146.5 L293.5 143.2 L293.8 141.8 L294.8 140.2 L295.0 139.0 L299.0 130.5 L302.8 124.2 L306.8 119.0 L316.5 108.8 L327.0 101.0 L329.8 99.5 L330.5 98.8 L331.0 98.8 L331.8 98.0 L332.8 97.8 L335.5 95.8 L336.2 95.8 L337.2 94.8 L342.0 92.5 L342.8 91.8 L350.8 87.8 L351.5 87.8 L353.0 86.8 L355.2 85.8 L356.0 85.8 L359.5 83.8 L360.5 83.8 L362.0 82.8 L362.8 82.8 L363.5 82.0 L365.0 81.8 L366.5 80.8 L367.2 80.8 L368.8 79.8 L369.5 79.8 L375.5 76.8 L376.5 76.8 L378.2 75.8 L379.2 75.8 L381.0 74.8 L381.8 74.8 L383.5 73.8 L384.2 73.8 L386.0 72.8 L389.2 71.8 L390.8 70.8 L392.0 70.8 L393.5 69.8 L394.2 69.8 L394.5 69.5Z M96.5 69.2 L99.0 70.8 L100.2 70.8 L106.2 73.8 L107.2 73.8 L108.5 74.8 L109.5 74.8 L113.5 76.8 L114.2 76.8 L118.2 78.8 L119.0 78.8 L120.5 79.8 L122.0 80.0 L123.0 80.8 L123.8 80.8 L124.8 81.5 L129.0 83.0 L130.0 83.8 L133.2 85.0 L134.0 85.8 L134.8 85.8 L136.2 86.8 L137.0 86.8 L138.2 87.8 L139.2 87.8 L142.8 89.8 L143.5 89.8 L146.5 91.5 L147.8 91.8 L148.5 92.5 L155.2 95.8 L156.2 96.8 L156.8 96.8 L163.2 100.8 L171.5 106.8 L175.0 109.8 L183.2 118.5 L187.8 124.2 L191.8 130.8 L193.8 134.8 L194.0 136.0 L195.0 137.5 L195.0 138.2 L196.0 139.8 L196.2 141.2 L196.8 141.8 L197.2 144.0 L197.8 144.5 L198.0 146.0 L200.0 150.8 L200.0 152.2 L201.0 154.2 L201.0 155.5 L202.0 157.8 L202.2 160.2 L203.0 161.8 L204.2 167.8 L205.0 169.5 L205.0 171.2 L206.0 174.2 L206.0 176.2 L207.0 178.8 L207.0 180.5 L208.0 183.2 L208.0 185.5 L208.8 187.5 L209.0 190.5 L210.0 193.5 L210.0 195.2 L211.0 199.5 L211.2 203.0 L212.0 205.2 L212.5 210.0 L213.5 213.8 L214.0 211.2 L214.0 208.2 L213.8 208.0 L213.8 203.2 L214.0 203.0 L214.0 200.0 L213.8 199.8 L213.8 99.8 L213.0 97.2 L212.8 94.2 L211.8 91.0 L208.8 86.0 L205.0 82.5 L201.5 80.0 L197.2 78.0 L196.2 78.0 L194.0 77.0 L191.0 77.0 L189.2 76.5 L183.8 76.2 L183.5 76.0 L179.0 76.0 L172.0 75.0 L166.8 75.0 L161.5 74.0 L157.2 74.0 L150.5 73.0 L146.5 73.0 L139.2 72.0 L131.5 71.8 L128.0 71.0 L123.2 71.0 L116.2 70.0 L109.5 70.0 L102.0 69.0 L97.0 69.0Z M7.5 6.5 L7.8 7.8 L8.2 7.8 L13.0 11.5 L18.5 15.0 L26.2 20.8 L28.2 21.8 L30.2 23.5 L31.5 24.0 L37.5 28.8 L49.5 36.8 L54.5 40.8 L59.2 43.8 L67.2 49.8 L210.5 49.8 L213.5 50.8 L215.5 50.8 L217.2 51.8 L218.2 51.8 L220.5 52.8 L225.2 55.8 L228.8 59.2 L231.8 63.8 L233.8 67.8 L234.0 69.5 L235.0 70.8 L235.0 72.8 L236.0 75.2 L236.0 78.8 L236.2 79.0 L236.2 273.0 L237.0 275.5 L237.0 278.2 L238.0 282.2 L238.0 285.0 L238.8 287.5 L239.0 290.8 L240.0 293.5 L240.0 295.8 L241.0 299.5 L241.0 301.5 L241.8 304.5 L242.0 308.0 L244.0 320.2 L244.0 322.5 L245.2 329.0 L246.0 327.5 L247.0 320.5 L247.8 317.8 L247.8 316.0 L248.8 312.2 L248.8 310.2 L249.8 306.5 L249.8 304.5 L250.8 300.2 L250.8 297.8 L251.8 293.5 L251.8 291.5 L252.8 287.5 L252.8 285.8 L253.8 281.5 L253.8 279.5 L254.5 277.2 L255.0 273.8 L255.0 208.5 L254.8 208.2 L255.0 206.5 L255.0 78.8 L255.8 73.5 L257.8 67.2 L261.0 61.5 L265.5 56.8 L269.0 54.0 L273.2 51.8 L274.2 51.8 L275.8 50.8 L277.5 50.8 L281.2 49.8 L422.5 49.8 L430.5 44.0 L434.2 41.8 L439.2 37.8 L441.2 36.8 L443.8 34.8 L447.5 32.5 L454.8 26.8 L466.8 18.8 L471.5 15.0 L481.8 8.0 L483.0 7.5 L482.8 6.8 L475.5 6.8 L475.2 6.5 L436.8 6.5 L436.5 6.8 L411.5 6.8 L411.2 6.5 L404.5 6.5 L404.2 6.8 L73.8 6.8 L73.5 6.5 L64.8 6.5 L64.5 6.8 L11.8 6.5 L11.0 6.8 L10.0 6.5 L9.5 6.8Z";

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
