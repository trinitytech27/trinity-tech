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

/* Displacement maps for the glass lens, drawn once: a fisheye bulge that
   inflates whatever sits under the glass, and a twirl that swirls it into a
   ribbon of colour. R/G hold the x/y offset around a neutral 128. */
function warpMap(kind: "bulge" | "twirl"): string {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(N, N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N) * 2 - 1;
      const y = ((j + 0.5) / N) * 2 - 1;
      const r = Math.hypot(x, y);
      let dx = 0;
      let dy = 0;
      if (r < 1) {
        if (kind === "bulge") {
          const f = 1 - r * r;
          dx = -x * f;
          dy = -y * f;
        } else {
          const a = 2.4 * (1 - r) * (1 - r);
          const cs = Math.cos(a);
          const sn = Math.sin(a);
          dx = x * cs - y * sn - x;
          dy = x * sn + y * cs - y;
        }
      }
      const o = (j * N + i) * 4;
      img.data[o] = Math.round(128 + dx * 127);
      img.data[o + 1] = Math.round(128 + dy * 127);
      img.data[o + 2] = 128;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // soften once here rather than in the filter on every frame
  const soft = document.createElement("canvas");
  soft.width = soft.height = N;
  const sctx = soft.getContext("2d");
  if (!sctx) return c.toDataURL("image/png");
  sctx.fillStyle = "rgb(128,128,128)";
  sctx.fillRect(0, 0, N, N);
  sctx.filter = "blur(3px)";
  sctx.drawImage(c, 0, 0);
  return soft.toDataURL("image/png");
}

function Icons({ inner = false }: { inner?: boolean }) {
  return (
    <div className={inner ? "tt-tj-icons tt-tj-icons--in" : "tt-tj-icons"} aria-hidden="true">
      {TILES.map((t, i) => (
        <span
          key={i}
          className="tt-tj-tile"
          style={{ "--x": t.x, "--y": t.y, "--mx": t.mx, "--my": t.my, "--s": t.s } as React.CSSProperties}
        >
          <AppTile app={t.app} uid={`${inner ? "in" : "out"}${i}`} />
        </span>
      ))}
    </div>
  );
}

/* ==========================================================================
   TOOLS SCENE — a full-screen scene on the night landscape, played one step
   per scroll. When it reaches the top of the screen the page holds there and
   each scroll (wheel notch, swipe or arrow key) plays exactly one step, in
   either direction:

   welcome  "Welcome to Trinity Tech" — nothing else on screen
   tools    the app icons fly in from the left and right round the headline
   ring     a glass ring wider than the screen closes in from outside, gathers
            the icons and refracts them into a circle
   logo     the circle rounds off into the Trinity tile: mark, frost, tagline
   day      the landscape turns from midnight blue to peach daylight

   One more scroll past either end lets the page carry on.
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
      const lens = q(".tt-tj-lens")[0] as HTMLElement;
      const glow = q(".tt-tj-glow")[0] as HTMLElement;
      const warp = q(".tt-tj-warp")[0] as HTMLElement;
      const inner = q(".tt-tj-icons--in")[0] as HTMLElement;
      const outer = q(".tt-tj-icons:not(.tt-tj-icons--in)")[0] as HTMLElement;
      const outerTiles = q(".tt-tj-icons:not(.tt-tj-icons--in) .tt-tj-tile");
      const lensBg = q(".tt-tj-lens-bg")[0] as HTMLElement;
      const welcome = q(".tt-tj-welcome")[0] as HTMLElement;
      const hint = q(".tt-tj-hint")[0] as HTMLElement;
      const head = q(".tt-tj-head")[0] as HTMLElement;
      const full = el.querySelectorAll("#tt-tj-warp feDisplacementMap");
      const lite = el.querySelectorAll("#tt-tj-warp-lite feDisplacementMap");
      const warpSoft = el.querySelector("#tt-tj-warp .tt-tj-soft");
      const twirlMap = warpMap("twirl");
      const bulgeMap = warpMap("bulge");
      const fullImgs = el.querySelectorAll("#tt-tj-warp feImage");
      fullImgs[0]?.setAttribute("href", twirlMap);
      fullImgs[1]?.setAttribute("href", bulgeMap);
      el.querySelector("#tt-tj-warp-lite feImage")?.setAttribute("href", bulgeMap);

      const small = () => window.innerWidth <= 700;
      const N = TILES.length;
      const px = (i: number) => (small() ? TILES[i % N].mx : TILES[i % N].x);
      const py = (i: number) => (small() ? TILES[i % N].my : TILES[i % N].y);

      /* ---- the glass ---- */
      const lensState = { k: 0, ca: 1 };
      const clamp = gsap.utils.clamp(0, 1);
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      let filterNow = "";
      let innerFilterNow = "";

      const drawLens = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const k = lensState.k;
        const circle = small() ? Math.min(w * 0.92, h * 0.6) : Math.min(h * 0.96, w * 0.8);
        const squircle = circle * 0.8;
        const tile = small() ? Math.min(w * 0.56, h * 0.32) : Math.min(h * 0.42, w * 0.34);
        let size: number, radius: number, mag: number, blur: number, bulge: number, twirl: number, ca: number;
        // the ring starts wider than the screen and closes in from outside
        const huge = Math.hypot(w, h) * 1.12 + 80;
        if (k <= 1) {
          const t = clamp(k);
          size = lerp(huge, circle, t);
          radius = 50;
          mag = 1;
          blur = 0;
          bulge = lerp(0.1, 0.34, t);
          twirl = 0;
          ca = lerp(0.004, 0.01, t);
        } else if (k <= 2) {
          const t = k - 1;
          size = lerp(circle, squircle, t);
          radius = lerp(50, 31, t);
          mag = 1;
          blur = lerp(0, 0.4, t);
          bulge = lerp(0.34, 0.4, t);
          twirl = lerp(0.04, 0.22, t);
          ca = lerp(0.01, 0.012, t);
        } else {
          const t = clamp(k - 2);
          size = lerp(squircle, tile, t);
          radius = lerp(31, 23, t);
          mag = lerp(1, (tile / squircle) * 1.05, t);
          blur = lerp(0.4, 2.5, t);
          bulge = lerp(0.4, 0.3, t);
          twirl = lerp(0.22, 0.8, t);
          ca = lerp(0.012, 0.014, t);
        }
        ca *= lensState.ca;

        // only glass you can see is refracted: past the screen edge there is
        // nothing to draw, so the filtered layer never grows beyond it
        const ww = Math.min(size, w * 1.1);
        const wh = Math.min(size, h * 1.14);
        warp.style.width = ww.toFixed(0) + "px";
        warp.style.height = wh.toFixed(0) + "px";
        const bx = size / ww;
        const by = size / wh;

        // while the ring is closing in, a lighter glass (bulge + colour split);
        // the swirl joins only once it is a circle
        const want = k < 1 ? "url(#tt-tj-warp-lite)" : "url(#tt-tj-warp)";
        if (want !== filterNow) warp.style.filter = filterNow = want;
        if (k < 1) {
          lite[0]?.setAttribute("scale", (bulge * Math.min(bx, by)).toFixed(3));
          lite[1]?.setAttribute("scale", ca.toFixed(4));
          lite[2]?.setAttribute("scale", (-ca).toFixed(4));
        } else {
          full[0]?.setAttribute("scale", twirl.toFixed(3));
          full[1]?.setAttribute("scale", bulge.toFixed(3));
          full[2]?.setAttribute("scale", ca.toFixed(4));
          full[3]?.setAttribute("scale", (-ca).toFixed(4));
          warpSoft?.setAttribute("stdDeviation", (0.7 / size).toFixed(5));
        }
        for (const node of [lens, glow]) {
          node.style.setProperty("--lw", size.toFixed(1) + "px");
          node.style.setProperty("--lh", size.toFixed(1) + "px");
          node.style.setProperty("--lr", radius.toFixed(2) + "%");
        }
        inner.style.width = w + "px";
        inner.style.height = h + "px";
        inner.style.transform = `translate(-50%, -50%) scale(${mag.toFixed(4)})`;
        const f = k <= 1 ? "none" : `blur(${blur.toFixed(1)}px) saturate(${(1.2 + twirl * 0.5).toFixed(2)})`;
        if (f !== innerFilterNow) inner.style.filter = innerFilterNow = f;
        lensBg.style.width = w + "px";
        lensBg.style.height = h + "px";
        lensBg.style.transform = `translate(-50%, -50%) scale(${(mag * 1.04).toFixed(4)})`;
      };

      /* ---- opening state: only the welcome ---- */
      gsap.set(outer, { autoAlpha: 1 });
      gsap.set(inner, { autoAlpha: 1 });
      gsap.set(".tt-tj-tile", { x: 0, y: 0, scale: 1, rotation: 0 });
      gsap.set(welcome, { autoAlpha: 1, y: 0 });
      gsap.set(hint, { autoAlpha: 1 });
      gsap.set(head, { autoAlpha: 0, yPercent: -50, y: 40, scaleY: 1 });
      gsap.set(".tt-tj-tag .tt-tj-line-in", { yPercent: 110 });
      gsap.set(lens, { autoAlpha: 0, scale: 1 });
      gsap.set(glow, { autoAlpha: 0 });
      gsap.set(".tt-tj-frost", { opacity: 0 });
      gsap.set(".tt-tj-mark", { autoAlpha: 0, scale: 0.94 });
      gsap.set(".tt-tj-bg-day", { opacity: 0 });
      gsap.set(".tt-tj-stars", { opacity: 0.8 });
      el.classList.remove("is-alive");
      drawLens();

      /* ---- the sequence; each step is played to its label ---- */
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      tl.addLabel("welcome", 0);

      // 1 — the welcome lifts away; the icons fly in from both sides
      tl.to(welcome, { autoAlpha: 0, y: -50, duration: 0.5, ease: "power2.in" }, 0)
        .to(hint, { autoAlpha: 0, duration: 0.3 }, 0)
        .to(head, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0.4);
      outerTiles.forEach((tile, i) => {
        const left = px(i) < 50;
        tl.fromTo(
          tile,
          {
            x: () => {
              const w = stage.clientWidth;
              return left ? -((px(i) / 100) * w + w * 0.16) : ((100 - px(i)) / 100) * w + w * 0.16;
            },
            rotation: left ? -14 : 14,
            autoAlpha: 0,
          },
          {
            x: 0,
            rotation: 0,
            autoAlpha: 1,
            duration: 0.75,
            ease: "power3.out",
            immediateRender: true,
          },
          0.12 + (TILES[i].d - 0.82) * 0.5,
        );
      });
      tl.addLabel("tools", 1.1);

      // 2 — a glass ring wider than the screen closes in from outside and
      // gathers the icons; the headline lets go as the glass passes over it
      const R0 = 1.1;
      const R1 = 2.3;
      tl.set(lens, { autoAlpha: 1 }, R0)
        .to(outer, { autoAlpha: 0, duration: 0.12 }, R0)
        .to(lensState, { k: 1, duration: R1 - R0, ease: "power2.inOut", onUpdate: drawLens }, R0)
        .to(".tt-tj-tile", {
          x: (i: number) => ((50 - px(i)) * 0.84 * stage.clientWidth) / 100,
          y: (i: number) => ((35 - 0.78 * py(i)) * stage.clientHeight) / 100,
          scale: 1.15,
          ease: "power2.inOut",
          duration: (i: number) => (R1 - R0 - 0.08) * (0.9 + (TILES[i % N].d - 0.82) * 0.28),
        }, R0 + 0.06)
        .to(head, { scaleY: 0.9, autoAlpha: 0, duration: 0.5, ease: "power2.in" }, R0 + 0.05);
      tl.addLabel("ring", R1);

      // 3 — the circle rounds off into a squircle and drops to the Trinity tile
      tl.to(lensState, { k: 2, duration: 0.3, ease: "none", onUpdate: drawLens }, R1)
        .to(lensState, { k: 3, duration: 0.3, ease: "power2.in", onUpdate: drawLens }, R1 + 0.3)
        .to(glow, { autoAlpha: 1, duration: 0.5, ease: "power1.out" }, R1 + 0.35)
        .fromTo(lens, { scale: 1.035 }, { scale: 1, duration: 0.6, ease: "power3.out" }, R1 + 0.6)
        .to(".tt-tj-mark", { autoAlpha: 1, scale: 1, duration: 0.55, ease: "power3.out" }, R1 + 0.6)
        .to(".tt-tj-frost", { opacity: 1, duration: 0.6, ease: "power1.inOut" }, R1 + 0.6)
        .to(inner, { autoAlpha: 0, duration: 0.6, ease: "power1.inOut" }, R1 + 0.65)
        .to(lensState, { ca: 0, duration: 0.6, onUpdate: drawLens }, R1 + 0.6)
        .to(".tt-tj-tag .tt-tj-line-in", { yPercent: 0, duration: 0.6, ease: "power3.out" }, R1 + 0.8);
      const LOGO = R1 + 1.45;
      tl.addLabel("logo", LOGO);

      // 4 — midnight blue → peach daylight, same camera
      tl.to(".tt-tj-bg-day", { opacity: 1, duration: 1.1, ease: "sine.inOut" }, LOGO)
        .to(".tt-tj-stars", { opacity: 0, duration: 0.8, ease: "sine.inOut" }, LOGO);
      tl.addLabel("day", LOGO + 1.1);

      const ALIVE = R1 + 1.1;
      tl.eventCallback("onUpdate", () => el.classList.toggle("is-alive", tl.time() >= ALIVE));

      /* ---- one step per scroll ---- */
      const html = document.documentElement;
      const last = STEPS.length - 1;
      let idx = 0;
      let locked = false;
      let busy = false;
      // a gesture is one burst of wheel events (a flick and its momentum) or
      // one touch: each gesture may play one step, however long it lasts
      let gesture = 0;
      let used = 0;
      let lastWheel = -1e9;
      const onWheelRaw = (e: WheelEvent) => {
        if (e.timeStamp - lastWheel > 260) gesture++;
        lastWheel = e.timeStamp;
      };
      const onTouchRaw = () => {
        gesture++;
      };
      window.addEventListener("wheel", onWheelRaw, { capture: true, passive: true });
      window.addEventListener("touchstart", onTouchRaw, { capture: true, passive: true });
      let playing: gsap.core.Tween | null = null;

      const stepTo = (n: number) => {
        const from = tl.time();
        const to = tl.labels[STEPS[n]];
        idx = n;
        busy = true;
        playing?.kill();
        playing = tl.tweenTo(to, {
          duration: gsap.utils.clamp(0.85, 1.35, Math.abs(to - from) * 0.95),
          ease: "power1.inOut",
          onComplete: () => {
            busy = false;
          },
        });
      };

      const scrollTo = (y: number, smooth: boolean) => {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(y, smooth ? { duration: 0.45, force: true, lock: true } : { immediate: true, force: true });
        else window.scrollTo(0, y);
      };

      const lock = (n: number) => {
        if (locked) return;
        locked = true;
        idx = n;
        used = gesture; // the scroll that brought the page here is not a step
        html.classList.add("tt-tj-locked");
        if (getLenis()) getLenis()?.stop();
        else html.classList.add("tt-tj-hold");
        scrollTo(st.start, false);
        observer.enable();
        window.addEventListener("keydown", onKey);
      };

      const release = (dir: 1 | -1) => {
        locked = false;
        observer.disable();
        window.removeEventListener("keydown", onKey);
        html.classList.remove("tt-tj-locked", "tt-tj-hold");
        const lenis = getLenis();
        lenis?.start();
        // carry on the way the visitor was going
        const y = st.start + dir * window.innerHeight * 0.55;
        if (lenis) lenis.scrollTo(y, { duration: 1 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      };

      // one step per gesture: a flick's trailing momentum is not a new scroll
      const step = (dir: 1 | -1, force = false) => {
        if (!locked || busy) return;
        if (!force) {
          if (gesture === used) return;
          used = gesture;
        }
        const n = idx + dir;
        if (n < 0) release(-1);
        else if (n > last) release(1);
        else stepTo(n);
      };

      const onKey = (e: KeyboardEvent) => {
        const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
        const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
        if (!down && !up) return;
        e.preventDefault();
        if (!e.repeat) step(down ? 1 : -1, true);
      };

      const observer = ScrollTrigger.observe({
        target: window,
        type: "wheel,touch",
        wheelSpeed: -1,
        tolerance: 8,
        preventDefault: true,
        onUp: () => step(1),
        onDown: () => step(-1),
      });
      observer.disable();

      // a jump made by a link (back to top, a section anchor) passes straight by
      const jumping = (self: ScrollTrigger) => {
        const lenis = getLenis();
        if (lenis) return Math.abs(lenis.targetScroll - self.start) > window.innerHeight * 1.5;
        return Math.abs(self.getVelocity()) > 6000;
      };

      const st = ScrollTrigger.create({
        trigger: scene,
        start: "top top",
        onEnter: (self) => {
          if (tl.progress() > 0.01) return;
          if (jumping(self)) {
            playing?.kill();
            tl.progress(1);
            idx = last;
          } else lock(0);
        },
        onLeaveBack: (self) => {
          if (tl.progress() < 0.99) return;
          if (jumping(self)) {
            playing?.kill();
            tl.progress(0);
            idx = 0;
          } else lock(last);
        },
        onRefresh: () => {
          const t = tl.time();
          tl.invalidate();
          tl.time(t);
          drawLens();
          if (locked) scrollTo(st.start, false);
        },
      });

      // arriving part-way down the page (reload, back button): the scene is
      // already finished above, or waiting at its welcome right here
      const y = window.scrollY;
      if (y > st.start + 4) {
        tl.progress(1);
        idx = last;
      } else if (Math.abs(y - st.start) <= 4) lock(0);

      const onResize = () => drawLens();
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("wheel", onWheelRaw, { capture: true });
        window.removeEventListener("touchstart", onTouchRaw, { capture: true });
        observer.kill();
        playing?.kill();
        if (locked) {
          html.classList.remove("tt-tj-locked", "tt-tj-hold");
          getLenis()?.start();
        }
        el.classList.remove("is-alive");
      };
    });

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="tt-tj" data-section="Tools" aria-label="Built with the tools you trust">

      {/* full-screen hero */}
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

          <span className="tt-tj-glow" aria-hidden="true" />
          <div className="tt-tj-lens" aria-hidden="true">
            <div className="tt-tj-warp">
              <img className="tt-tj-lens-bg" src="/brand/hero-mountain-night.webp" alt="" loading="lazy" decoding="async" />
              <Icons inner />
            </div>
            <span className="tt-tj-frost" />
            <span className="tt-tj-mark" />
            <span className="tt-tj-rim" />
            <span className="tt-tj-edge" />
          </div>

          <div className="tt-tj-copy">
            <h2 className="tt-tj-text tt-tj-welcome">
              <span className="tt-tj-kicker">Welcome to</span>
              <span className="tt-tj-name">Trinity Tech</span>
            </h2>
            <p className="tt-tj-hint" aria-hidden="true">
              <span>Scroll</span>
              <span className="tt-tj-hint-line" />
            </p>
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

          <svg className="tt-tj-defs" width="0" height="0" aria-hidden="true">
            {/* while the ring closes in: bulge and colour split only */}
            <filter
              id="tt-tj-warp-lite"
              x="0"
              y="0"
              width="1"
              height="1"
              primitiveUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB"
            >
              <feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="bulge" />
              <feDisplacementMap in="SourceGraphic" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="warped" />
              <feDisplacementMap in="warped" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="outR" />
              <feDisplacementMap in="warped" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="outB" />
              <feColorMatrix in="outR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feColorMatrix in="warped" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="outB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
              <feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
            </filter>
            <filter
              id="tt-tj-warp"
              x="0"
              y="0"
              width="1"
              height="1"
              primitiveUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB"
            >
              <feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="twirl" />
              <feDisplacementMap in="SourceGraphic" in2="twirl" scale="0" xChannelSelector="R" yChannelSelector="G" result="swirled" />
              <feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="bulge" />
              <feDisplacementMap in="swirled" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="warped" />
              <feDisplacementMap in="warped" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="outR" />
              <feDisplacementMap in="warped" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="outB" />
              <feColorMatrix in="outR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feColorMatrix in="warped" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="outB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
              <feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rgb" />
              <feGaussianBlur className="tt-tj-soft" in="rgb" stdDeviation="0.0018" />
            </filter>
          </svg>
        </div>
      </div>

    </section>
  );
}
