/**
 * Water on every press: tapping a button or link sends a ring of water out
 * from the finger, a second fainter ring after it, and a few small bubbles
 * that rise and pop. It is drawn in a layer laid over the button (same size,
 * same corners, clipped), so the button's own styles are never touched.
 * Only transforms and opacity animate; everything is removed when done.
 */
import "./water-ripple.css";

const TARGETS = 'button, a[href], [role="button"], input[type="submit"], input[type="button"], label[for]';
const MAX_LIVE = 6;

export function installWaterRipple() {
  if (typeof window === "undefined" || (window as { __ttRipple?: boolean }).__ttRipple) return;
  (window as { __ttRipple?: boolean }).__ttRipple = true;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let live = 0;

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (still.matches || e.button > 0 || live >= MAX_LIVE) return;
      const el = (e.target as Element | null)?.closest?.(TARGETS) as HTMLElement | null;
      // the menu bar has its own water; disabled controls stay dry
      if (!el || el.closest(".nimbus-nav, [data-no-ripple]") || (el as HTMLButtonElement).disabled) return;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      const cs = getComputedStyle(el);

      const layer = document.createElement("span");
      layer.className = "tt-water";
      layer.setAttribute("aria-hidden", "true");
      const s = layer.style;
      s.left = r.left + "px";
      s.top = r.top + "px";
      s.width = r.width + "px";
      s.height = r.height + "px";
      s.borderRadius = cs.borderRadius;
      s.color = cs.color;

      // the ring must reach the farthest corner from the press
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const reach = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      const d = Math.max(24, reach * 2);
      const ring = (cls: string) => {
        const n = document.createElement("i");
        n.className = cls;
        n.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px`;
        layer.appendChild(n);
      };
      ring("tt-water-ring");
      ring("tt-water-ring tt-water-ring2");

      // a few bubbles from the press, each its own size, drift and speed
      const count = r.width > 120 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const b = document.createElement("b");
        const size = 3 + Math.random() * 5;
        b.className = "tt-water-bubble";
        b.style.cssText =
          `left:${x - size / 2 + (Math.random() - 0.5) * 18}px;top:${y - size / 2}px;` +
          `width:${size}px;height:${size}px;` +
          `--dx:${((Math.random() - 0.5) * 26).toFixed(1)}px;` +
          `--dy:${(-(14 + Math.random() * Math.min(34, r.height * 0.9))).toFixed(1)}px;` +
          `animation-delay:${(60 + Math.random() * 160).toFixed(0)}ms;` +
          `animation-duration:${(520 + Math.random() * 260).toFixed(0)}ms`;
        layer.appendChild(b);
      }

      document.body.appendChild(layer);
      live++;
      let gone = false;
      const done = () => {
        if (gone) return;
        gone = true;
        live--;
        layer.remove();
      };
      // the slowest piece ends well inside this
      window.setTimeout(done, 1250);
      // a scroll moves the button away from the layer: let it go at once
      window.addEventListener("scroll", done, { once: true, passive: true });
    },
    { passive: true, capture: true },
  );
}
