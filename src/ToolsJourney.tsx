import { useLayoutEffect, useRef } from "react";

import { gsap, getLenis, ScrollTrigger } from "./scroll";
import { AppTile, type AppId } from "./AppIcons";
import "./tools-journey.css";

const MOTION = "(prefers-reduced-motion: no-preference)";

/* Ten tiles scattered loosely around the headline — x/y are the tile centre
   in % of the hero; m* are the phone positions, kept clear of the text. */
type Tile = { app: AppId; x: number; y: number; mx: number; my: number; s: number; d: number };
const TILES: Tile[] = [
  // left side
  { app: "codex", x: 20.2, y: 25, mx: 17, my: 24, s: 1, d: 1.0 },
  { app: "pencil", x: 35.5, y: 27, mx: 45, my: 30, s: 0.8, d: 0.82 },
  { app: "blocks", x: 10.2, y: 55.5, mx: 13, my: 40, s: 0.78, d: 0.9 },
  { app: "claude", x: 21.8, y: 54, mx: 18, my: 66, s: 1, d: 1.08 },
  { app: "github", x: 32, y: 80.4, mx: 27, my: 86, s: 1, d: 1.18 },
  // right side
  { app: "supabase", x: 64, y: 24, mx: 76, my: 60, s: 0.9, d: 1.12 },
  { app: "vscode", x: 78.5, y: 30, mx: 72, my: 38, s: 1, d: 0.94 },
  { app: "figma", x: 89.5, y: 47, mx: 86, my: 70, s: 1, d: 1.15 },
  { app: "tailwind", x: 73.6, y: 61, mx: 56, my: 79, s: 0.8, d: 0.86 },
  { app: "vercel", x: 79, y: 88, mx: 82, my: 90, s: 0.78, d: 1.04 },
];

function Icons() {
  return (
    <div className="tt-tj-icons" aria-hidden="true">
      {TILES.map((t, i) => (
        <span
          key={i}
          className="tt-tj-tile"
          style={{ "--x": t.x, "--y": t.y, "--mx": t.mx, "--my": t.my, "--s": t.s } as React.CSSProperties}
        >
          <AppTile app={t.app} uid={`tj${i}`} />
        </span>
      ))}
    </div>
  );
}

/* ==========================================================================
   TOOLS SCENE — follows the framed hero on Home. It rises as a framed card
   (like the hero's) that opens out to the full screen, then holds while the
   scroll plays it, settling on each step:

   welcome  "Welcome to Trinity Tech"
   tools    the app icons glide in from the left and right
   ring     a glass ring wider than the screen closes in and gathers them
   logo     the ring tightens into the Trinity tile; the tagline comes up
   day      midnight blue turns to peach daylight

   Scrolling back up plays it in reverse. Everything moves with transforms
   and opacity (plus one thin SVG outline), so it stays smooth.
   ========================================================================== */
const STEPS = ["welcome", "tools", "ring", "logo", "day"] as const;

export default function ToolsJourney() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();

    mm.add(MOTION, () => {
      const q = gsap.utils.selector(el);
      const scene = q(".tt-tj-scene")[0] as HTMLElement;
      const stage = q(".tt-tj-stage")[0] as HTMLElement;
      const bg = q(".tt-tj-bg")[0] as HTMLElement;
      const icons = q(".tt-tj-icons")[0] as HTMLElement;
      const tiles = q(".tt-tj-tile");
      const glass = q(".tt-tj-glass")[0] as HTMLElement;
      const ring = el.querySelector(".tt-tj-ring") as SVGRectElement;
      const halo = el.querySelector(".tt-tj-halo") as SVGRectElement;
      const ringSvg = el.querySelector(".tt-tj-ringsvg") as SVGSVGElement;
      const logo = q(".tt-tj-logo")[0] as HTMLElement;
      const welcome = q(".tt-tj-welcome")[0] as HTMLElement;
      const welcomeIn = q(".tt-tj-welcome-in")[0] as HTMLElement;
      const head = q(".tt-tj-head")[0] as HTMLElement;

      const small = () => window.innerWidth <= 700;
      const N = TILES.length;
      const px = (i: number) => (small() ? TILES[i % N].mx : TILES[i % N].x);
      const py = (i: number) => (small() ? TILES[i % N].my : TILES[i % N].y);
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const clamp = gsap.utils.clamp(0, 1);

      /* ---- the ring: one SVG rectangle that is a circle, then a squircle,
         then the tile's outline ---- */
      const shape = { k: 0 };
      // the stage size, read once per resize rather than on every frame
      let w = stage.clientWidth;
      let h = stage.clientHeight;
      const measure = () => {
        w = stage.clientWidth;
        h = stage.clientHeight;
      };
      const drawRing = () => {
        const k = shape.k;
        const circle = small() ? Math.min(w * 0.9, h * 0.58) : Math.min(h * 0.9, w * 0.78);
        const squircle = circle * 0.78;
        const tile = small() ? Math.min(w * 0.56, h * 0.32) : Math.min(h * 0.42, w * 0.34);
        const huge = Math.hypot(w, h) * 1.1 + 60;
        let size: number;
        let r: number;
        if (k <= 1) {
          size = lerp(huge, circle, clamp(k));
          r = 0.5;
        } else if (k <= 2) {
          size = lerp(circle, squircle, k - 1);
          r = lerp(0.5, 0.31, k - 1);
        } else {
          size = lerp(squircle, tile, clamp(k - 2));
          r = lerp(0.31, 0.23, clamp(k - 2));
        }
        const x = (w - size) / 2;
        const y = h * 0.46 - size / 2;
        // the glass is a circle-sized disc, scaled; its corners follow the ring
        glass.style.width = glass.style.height = circle.toFixed(0) + "px";
        glass.style.marginLeft = glass.style.marginTop = (-circle / 2).toFixed(0) + "px";
        const gs = size / circle;
        glass.style.transform = `scale(${gs.toFixed(4)})`;
        const gr = (r * 100).toFixed(1) + "%";
        if (glass.style.borderRadius !== gr) glass.style.borderRadius = gr;
        for (const node of [halo, ring]) {
          node.setAttribute("x", x.toFixed(1));
          node.setAttribute("y", y.toFixed(1));
          node.setAttribute("width", size.toFixed(1));
          node.setAttribute("height", size.toFixed(1));
          node.setAttribute("rx", (size * r).toFixed(1));
        }
      };

      /* ---- opening state: only the welcome ---- */
      gsap.set(welcome, { autoAlpha: 1, y: 0 });
      gsap.set(head, { autoAlpha: 0, y: 36 });
      gsap.set(icons, { rotation: 0, scale: 1 });
      gsap.set(tiles, { x: 0, y: 0, scale: 1, autoAlpha: 0 });
      gsap.set(ringSvg, { autoAlpha: 0 });
      gsap.set(glass, { opacity: 0 });
      gsap.set(logo, { autoAlpha: 0, scale: 1.08 });
      gsap.set(".tt-tj-tag .tt-tj-line-in", { yPercent: 110 });
      gsap.set(".tt-tj-bg-day", { opacity: 0 });
      gsap.set(".tt-tj-stars", { opacity: 0.8 });
      el.classList.remove("is-alive");
      drawRing();

      /* ---- the entrance: a framed card, like the hero's, opens out to the
         full screen as it comes up; the welcome rises with it ---- */
      const inset = () => Math.max(10, Math.min(18, window.innerWidth * 0.012));
      const radius = () => Math.max(16, Math.min(26, window.innerWidth * 0.016));
      gsap.fromTo(
        stage,
        { clipPath: () => `inset(0px ${inset()}px 0px ${inset()}px round ${radius()}px)` },
        {
          clipPath: "inset(0px 0px 0px 0px round 0px)",
          ease: "none",
          scrollTrigger: {
            trigger: scene,
            start: "top 85%",
            end: "top top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
      gsap.fromTo(
        bg,
        { scale: 1.14, yPercent: -4 },
        {
          scale: 1,
          yPercent: 0,
          ease: "none",
          scrollTrigger: { trigger: scene, start: "top bottom", end: "top top", scrub: true },
        },
      );
      gsap.fromTo(
        welcomeIn,
        { y: 70, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          ease: "power2.out",
          scrollTrigger: { trigger: scene, start: "top 70%", end: "top 10%", scrub: true },
        },
      );

      /* ---- the steps ---- */
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      tl.addLabel("welcome", 0);

      // 1 — the welcome lifts away; the icons glide in from both sides
      tl.to(welcome, { autoAlpha: 0, y: -46, duration: 0.45, ease: "power1.in" }, 0.05)
        .to(head, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.45);
      tiles.forEach((tile, i) => {
        const left = px(i) < 50;
        // the outermost icons arrive first, the ones nearest the text last
        const edge = left ? px(i) : 100 - px(i);
        tl.fromTo(
          tile,
          {
            x: () => (left ? -1 : 1) * w * (0.2 + edge / 250),
            autoAlpha: 0,
            scale: 0.9,
          },
          { x: 0, autoAlpha: 1, scale: 1, duration: 0.62, ease: "power2.out", immediateRender: false },
          0.12 + (edge / 50) * 0.26,
        );
      });
      tl.addLabel("tools", 1);

      // 2 — a ring wider than the screen closes in and gathers the icons;
      // the headline lets go as it passes
      const R0 = 1;
      const R1 = 2.2;
      tl.to(ringSvg, { autoAlpha: 1, duration: 0.15 }, R0)
        .to(shape, { k: 1, duration: R1 - R0, ease: "power2.inOut", onUpdate: drawRing }, R0)
        .to(glass, { opacity: 1, duration: R1 - R0, ease: "power1.in" }, R0)
        .to(head, { autoAlpha: 0, y: -24, scale: 0.96, duration: 0.45, ease: "power1.in" }, R0 + 0.1)
        .to(
          tiles,
          {
            x: (i: number) => ((50 - px(i)) * 0.84 * w) / 100,
            y: (i: number) => ((46 - py(i)) * 0.78 * h) / 100,
            scale: 1.1,
            ease: "power2.inOut",
            duration: (i: number) => (R1 - R0 - 0.06) * (0.9 + (TILES[i % N].d - 0.82) * 0.28),
          },
          R0 + 0.06,
        );
      tl.addLabel("ring", R1);

      // 3 — the circle swirls tighter into a squircle, then the Trinity tile
      tl.to(shape, { k: 3, duration: 0.9, ease: "power2.inOut", onUpdate: drawRing }, R1)
        .to(icons, { rotation: 32, scale: 0.55, duration: 0.9, ease: "power2.inOut" }, R1)
        .to(tiles, { autoAlpha: 0, duration: 0.35, ease: "power1.in" }, R1 + 0.5)
        .to(logo, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out" }, R1 + 0.62)
        .to(glass, { opacity: 0, duration: 0.3 }, R1 + 0.7)
        .to(ringSvg, { autoAlpha: 0, duration: 0.3 }, R1 + 0.85)
        .to(".tt-tj-tag .tt-tj-line-in", { yPercent: 0, duration: 0.45, ease: "power2.out" }, R1 + 0.75);
      const LOGO = R1 + 1.2;
      tl.addLabel("logo", LOGO);

      // 4 — midnight blue → peach daylight, same camera
      tl.to(".tt-tj-bg-day", { opacity: 1, duration: 1, ease: "sine.inOut" }, LOGO)
        .to(".tt-tj-stars", { opacity: 0, duration: 0.7, ease: "sine.inOut" }, LOGO);
      tl.addLabel("day", LOGO + 1);

      const ALIVE = R1 + 1;
      tl.eventCallback("onUpdate", () => el.classList.toggle("is-alive", tl.time() >= ALIVE));

      // the scroll drives the steps...
      const st = ScrollTrigger.create({
        trigger: scene,
        start: "top top",
        end: () => "+=" + window.innerHeight * (STEPS.length - 1) * 0.85,
        pin: true,
        anticipatePin: 1,
        scrub: 0.35,
        animation: tl,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onRefresh: drawRing,
      });

      // ...and when the scroll comes to rest the page glides on to the next
      // step in the direction it was going (or back, after only a nudge)
      const stepY = () =>
        STEPS.map((l) => st.start + (tl.labels[l] / tl.duration()) * (st.end - st.start));
      let anchor: number | null = null;
      let gliding = false;
      const glide = (y: number, to: number) => {
        gliding = true;
        const done = () => {
          gliding = false;
          anchor = to;
        };
        const duration = gsap.utils.clamp(0.45, 0.95, Math.abs(to - y) / 900);
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(to, { duration, easing: (t) => 1 - Math.pow(1 - t, 3), onComplete: done });
        else {
          window.scrollTo({ top: to, behavior: "smooth" });
          gsap.delayedCall(duration + 0.3, done);
        }
      };
      const onScrollEnd = () => {
        if (gliding) return;
        const y = window.scrollY;
        if (y < st.start - 2 || y > st.end + 2) {
          anchor = null;
          return;
        }
        const ys = stepY();
        const gap = ys[1] - ys[0];
        // coming in from above or below, the step to measure from is the end it entered by
        const from = anchor ?? (y - st.start < st.end - y ? ys[0] : ys[ys.length - 1]);
        const d = y - from;
        let to: number;
        if (Math.abs(d) < gap * 0.12) to = from;
        else if (d > 0) to = ys.find((v) => v > from + 1 && v >= y - 1) ?? ys[ys.length - 1];
        else to = [...ys].reverse().find((v) => v < from - 1 && v <= y + 1) ?? ys[0];
        if (Math.abs(to - y) < 2) anchor = to;
        else glide(y, to);
      };
      ScrollTrigger.addEventListener("scrollEnd", onScrollEnd);

      const onResize = () => {
        measure();
        drawRing();
      };
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        ScrollTrigger.removeEventListener("scrollEnd", onScrollEnd);
        el.classList.remove("is-alive");
      };
    });

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="tt-tj" data-section="Tools" aria-label="Built with the tools you trust">
      <div className="tt-tj-scene">
        <div className="tt-tj-stage">
          <div className="tt-tj-bg">
            <img
              className="tt-tj-bg-night"
              src="/brand/hero-mountain-night.webp"
              srcSet="/brand/hero-mountain-night-1000.webp 1000w, /brand/hero-mountain-night.webp 2000w"
              sizes="100vw"
              alt=""
              loading="lazy"
              decoding="async"
            />
            <img
              className="tt-tj-bg-day"
              src="/brand/hero-mountain.webp"
              srcSet="/brand/hero-mountain-1000.webp 1000w, /brand/hero-mountain.webp 2000w"
              sizes="100vw"
              alt=""
              loading="lazy"
              decoding="async"
            />
            <span className="tt-tj-stars" />
            <span className="tt-tj-shade" />
          </div>

          <Icons />

          {/* the glass: drawn once at circle size and scaled, so moving it costs nothing */}
          <span className="tt-tj-glass" aria-hidden="true" />

          {/* the glass ring: a circle, then a squircle, then the tile outline */}
          <svg className="tt-tj-ringsvg" aria-hidden="true">
            <defs>
              <linearGradient id="tt-tj-rimfill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffd1f4" />
                <stop offset="0.35" stopColor="#ff6ad5" />
                <stop offset="0.6" stopColor="#c58bff" />
                <stop offset="0.82" stopColor="#fff3d6" />
                <stop offset="1" stopColor="#ff6ad5" />
              </linearGradient>
            </defs>
            <rect className="tt-tj-halo" fill="none" stroke="url(#tt-tj-rimfill)" />
            <rect className="tt-tj-ring" fill="none" stroke="url(#tt-tj-rimfill)" />
          </svg>

          {/* the finished Trinity tile */}
          <div className="tt-tj-logo" aria-hidden="true">
            <span className="tt-tj-glow" />
            <span className="tt-tj-frost" />
            <span className="tt-tj-mark" />
            <span className="tt-tj-edge" />
          </div>

          <div className="tt-tj-copy">
            <h2 className="tt-tj-text tt-tj-welcome">
              <span className="tt-tj-welcome-in">
                <span className="tt-tj-kicker">Welcome to</span>
                <span className="tt-tj-name">Trinity Tech</span>
              </span>
            </h2>
            <p className="tt-tj-text tt-tj-head">
              <span>Work in the tools</span>
              <span>you already trust.</span>
            </p>
            <p className="tt-tj-text tt-tj-tag">
              <span className="tt-tj-line">
                <span className="tt-tj-line-in">Your vision. Our code.</span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
