import { useLayoutEffect, useRef } from "react";

import { gsap, ScrollTrigger } from "./scroll";
import { AppTile, type AppId } from "./AppIcons";
import { buildAtlas, createLens, type Lens, type LensTile } from "./glassLens";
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
      const frostEl = q(".tt-tj-frost")[0] as HTMLElement;
      const head = q(".tt-tj-head")[0] as HTMLElement;
      const lensCanvas = q(".tt-tj-lens")[0] as HTMLCanvasElement;
      const nightImg = q(".tt-tj-bg-night")[0] as HTMLImageElement;

      const small = () => window.innerWidth <= 700;
      const N = TILES.length;
      const px = (i: number) => (small() ? TILES[i % N].mx : TILES[i % N].x);
      const py = (i: number) => (small() ? TILES[i % N].my : TILES[i % N].y);
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const clamp = gsap.utils.clamp(0, 1);

      /* ---- the ring: one SVG rectangle that is a circle, then a squircle,
         then the tile's outline ---- */
      const shape = { k: 0 };
      const lensBox = { size: 0, r: 0.5 };
      // what the glass does: bend light, twirl what it holds, frost over
      const fx = { alpha: 0, power: 1.05, twirl: 0, frost: 0, zoom: 1, glow: 0, squash: 0 };
      let lens: Lens | null = createLens(lensCanvas, small() ? 1 : 1.25);
      let lensOn = false;
      // while the lens is on screen it draws the tiles itself; the DOM ones hide
      // the icons have the first ~30% of the scroll to themselves; the glass
      // comes the moment the last one lands, so none of them ever rests
      const R0 = 0.55;
      const R1 = 1.3;
      const LENS_END = R1 + 1.45;
      let tileW = (q(".tt-tj-tile")[0] as HTMLElement | undefined)?.offsetWidth ?? 100;
      const lensTiles: LensTile[] = [];
      // how far each icon has been drawn into the glass (0..1); added on top of
      // its own flight, so the two motions blend instead of fighting
      const pull = TILES.map(() => ({ k: 0 }));
      const pullTo = (i: number) => ({
        x: ((50 - px(i)) * 0.74 * w) / 100,
        y: ((46 - py(i)) * 0.7 * h) / 100,
      });
      const drawLens = () => {
        if (!lens || !lens.ready()) return;
        const t = tl.time();
        const live = t > R0 && t < LENS_END;
        if (live !== lensOn) icons.style.visibility = live ? "hidden" : "";
        if (!live) {
          if (lensOn) lens.clear();
          lensOn = false;
          return;
        }
        lensOn = true;
        // where each tile really is: its own move, then the group's turn and scale
        const ox = w * 0.5;
        const oy = h * 0.46;
        const gr = ((gsap.getProperty(icons, "rotation") as number) * Math.PI) / 180;
        const gsc = gsap.getProperty(icons, "scale") as number;
        const cs = Math.cos(gr);
        const sn = Math.sin(gr);
        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i] as HTMLElement;
          const pk = pull[i % N].k;
          const to = pullTo(i);
          const bx = (px(i) / 100) * w + (gsap.getProperty(t, "x") as number) + to.x * pk;
          const by = (py(i) / 100) * h + (gsap.getProperty(t, "y") as number) + to.y * pk;
          const dx = (bx - ox) * gsc;
          const dy = (by - oy) * gsc;
          const sc = (gsap.getProperty(t, "scale") as number) * (1 + 0.1 * pk) * gsc;
          lensTiles[i] = {
            x: ox + cs * dx - sn * dy,
            y: oy + sn * dx + cs * dy,
            half: ((tileW / TILES[0].s) * TILES[i % N].s * sc) / 2,
            rot: gr,
            alpha: gsap.getProperty(t, "opacity") as number,
          };
        }
        const half = lensBox.size / 2;
        // like a drop of water, the glass narrows a little as it falls in
        const sq = fx.squash;
        lens.render(
          {
            cx: w / 2,
            cy: h * 0.46,
            hx: half * (1 - 0.13 * sq),
            hy: half * (1 + 0.03 * sq),
            rad: lensBox.size * lensBox.r,
            power: fx.power,
            twirl: fx.twirl,
            frost: fx.frost,
            alpha: fx.alpha,
            phase: shape.k * 1.4,
            // once the glass is here, nothing of the icons shows outside it
            clip: fx.alpha,
            zoom: fx.zoom,
            glow: fx.glow,
          },
          lensTiles,
        );
      };
      if (lens) {
        el.classList.add("has-lens");
        const l = lens;
        const appEls = TILES.map((_, i) => (tiles[i] as HTMLElement).querySelector(".tt-app") as HTMLElement);
        // the night photo is lazy: wait for it to arrive rather than decode early
        const photo = new Promise<HTMLImageElement>((resolve, reject) => {
          if (nightImg.complete && nightImg.naturalWidth) resolve(nightImg);
          else {
            nightImg.addEventListener("load", () => resolve(nightImg), { once: true });
            nightImg.addEventListener("error", reject, { once: true });
          }
        });
        Promise.all([buildAtlas(appEls), photo])
          .then(([atlas, img]) => {
            if (lens !== l) return;
            l.resize(w, h);
            l.setAtlas(atlas.canvas, atlas.cols);
            l.setBackground(img, 0.62);
            drawLens();
          })
          .catch(() => {
            // no lens after all: the outline ring takes over
            l.destroy();
            lens = null;
            el.classList.remove("has-lens");
            drawRing();
          });
      }
      // the stage size, read once per resize rather than on every frame
      let w = stage.clientWidth;
      let h = stage.clientHeight;
      const measure = () => {
        w = stage.clientWidth;
        h = stage.clientHeight;
        tileW = (tiles[0] as HTMLElement | undefined)?.offsetWidth ?? tileW;
        lens?.resize(w, h);
      };
      const drawRing = () => {
        const k = shape.k;
        const circle = small() ? Math.min(w * 0.9, h * 0.58) : Math.min(h * 0.9, w * 0.78);
        const squircle = circle * 0.78;
        const tile = small() ? Math.min(w * 0.56, h * 0.32) : Math.min(h * 0.32, w * 0.26);
        // the glass starts just inside the screen's long side, so its rim is
        // on screen the moment it comes and sweeps straight in
        const huge = Math.max(w, h) * 0.92;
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
        lensBox.size = size;
        lensBox.r = r;
        if (lens) return;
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
      gsap.set(frostEl, { opacity: 0 });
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
      tl.to(welcome, { autoAlpha: 0, y: -46, duration: 0.22, ease: "power1.in" }, 0)
        .to(head, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, 0.22);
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
          { x: 0, autoAlpha: 1, scale: 1, duration: 0.62, ease: "power1.out", immediateRender: false },
          0.12 + (edge / 50) * 0.26,
        );
      });
      tl.addLabel("tools", 1);

      // 2 — a ring wider than the screen closes in and gathers the icons;
      // the headline lets go as it passes
      tl.to(ringSvg, { autoAlpha: 1, duration: 0.15 }, R0)
        // no fade: the glass is there at once but does nothing yet, so the
        // page looks exactly the same; then its bending grows in
        .set(fx, { alpha: 1 }, R0)
        // a thick rim at first: it bends in light from far outside, so the
        // icons still flying in show up inside it as clones, then it thins
        .fromTo(fx, { power: 0 }, { power: 1.7, duration: 0.12, ease: "sine.out", immediateRender: false }, R0)
        .to(fx, { power: 1.05, duration: R1 - R0 - 0.12, ease: "sine.inOut" }, R0 + 0.12)
        .fromTo(fx, { zoom: 1 }, { zoom: 2.2, duration: R1 - R0, ease: "sine.in", immediateRender: false }, R0)
        .to(fx, { twirl: 0.8, duration: R1 - R0 - 0.25, ease: "power1.in" }, R0 + 0.25)
        .to(fx, { squash: 1, duration: (R1 - R0) * 0.45, ease: "sine.inOut", yoyo: true, repeat: 1 }, R0 + 0.15)
        .to(shape, { k: 1, duration: R1 - R0, ease: "power1.out", onUpdate: drawRing }, R0)
        .to(glass, { opacity: 1, duration: R1 - R0, ease: "power1.in" }, R0)
        .to(head, { autoAlpha: 0, y: -24, scale: 0.96, duration: 0.35, ease: "power1.in" }, R0 + 0.2);
      // the glass draws the icons in, each at its own pace (deeper ones slower)
      const pullDur = (i: number) => (R1 - R0) * (0.9 + (TILES[i % N].d - 0.82) * 0.28);
      if (lens) {
        pull.forEach((p, i) => tl.to(p, { k: 1, ease: "power1.inOut", duration: pullDur(i) }, R0));
      } else
        tl.to(
          tiles,
          {
            x: (i: number) => ((50 - px(i)) * 0.84 * w) / 100,
            y: (i: number) => ((46 - py(i)) * 0.78 * h) / 100,
            scale: 1.1,
            ease: "power2.inOut",
            duration: pullDur,
          },
          Math.max(R0 + 0.06, 1),
        );
      tl.addLabel("ring", R1);

      // 3 — the circle swirls tighter into a squircle, then the Trinity tile
      tl.to(shape, { k: 3, duration: 0.9, ease: "power2.inOut", onUpdate: drawRing }, R1)
        .to(icons, { rotation: 32, scale: lens ? 0.6 : 0.55, duration: 0.9, ease: "power2.inOut" }, R1)
        // inside the glass the icons twirl and melt, then frost over, colours and all
        .to(fx, { twirl: 2.2, power: 1.35, duration: 0.9, ease: "power2.inOut" }, R1)
        .to(fx, { frost: 1, duration: 0.6, ease: "power1.inOut" }, R1 + 0.45)
        .to(fx, { glow: 1, duration: 0.7, ease: "sine.inOut" }, R1 + 0.25)
        .to(tiles, { autoAlpha: 0, duration: 0.3, ease: "power1.in" }, lens ? R1 + 1.1 : R1 + 0.5)
        // the mark lands on the coloured glass, then the glass turns to milk
        .to(logo, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "power2.out" }, R1 + 0.6)
        .to(frostEl, { opacity: 1, duration: 0.4, ease: "sine.inOut" }, lens ? R1 + 0.9 : R1 + 0.6)
        .to(fx, { alpha: 0, duration: 0.2, ease: "power1.in" }, R1 + 1.2)
        .to(glass, { opacity: 0, duration: 0.3 }, R1 + 0.7)
        .to(ringSvg, { autoAlpha: 0, duration: 0.3 }, R1 + 0.85)
        .to(".tt-tj-tag .tt-tj-line-in", { yPercent: 0, duration: 0.45, ease: "power2.out" }, R1 + 0.75);
      const LOGO = R1 + 1.45;
      tl.addLabel("logo", LOGO);

      // a breath on the finished logo, then the pin lets go and the projects
      // follow straight on
      tl.to({}, { duration: 0.12 }, LOGO);

      const ALIVE = R1 + 1;
      tl.eventCallback("onUpdate", () => {
        el.classList.toggle("is-alive", tl.time() >= ALIVE);
        drawLens();
      });

      // the scroll plays the whole scene as one continuous flow
      const pinST = ScrollTrigger.create({
        trigger: scene,
        start: "top top",
        end: () => "+=" + window.innerHeight * 0.92 * tl.duration(),
        pin: true,
        anticipatePin: 1,
        // every bit of scroll moves the scene, and only scroll moves it
        scrub: true,
        animation: tl,
        // the scene is opaque while pinned: the stars behind it can sleep
        onToggle: (st) => window.dispatchEvent(new CustomEvent("tt:cover", { detail: st.isActive })),
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onRefresh: drawRing,
      });

      // 4 — midnight blue → peach daylight while the scene scrolls away and
      // the projects rise in under it: no extra pinned stretch after the logo
      const dayTl = gsap
        .timeline({ paused: true })
        .to(".tt-tj-bg-day", { opacity: 1, duration: 1, ease: "sine.inOut" }, 0)
        .to(".tt-tj-stars", { opacity: 0, duration: 0.7, ease: "sine.inOut" }, 0);
      ScrollTrigger.create({
        start: () => pinST.end - window.innerHeight * 0.12,
        end: () => pinST.end + window.innerHeight * 0.7,
        scrub: true,
        animation: dayTl,
        invalidateOnRefresh: true,
        onUpdate: (st) => el.classList.toggle("is-day", st.progress > 0.25),
      });

      const onResize = () => {
        measure();
        drawRing();
        drawLens();
      };
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        lens?.destroy();
        lens = null;
        el.classList.remove("has-lens");
        icons.style.visibility = "";
        el.classList.remove("is-alive", "is-day");
        window.dispatchEvent(new CustomEvent("tt:cover", { detail: false }));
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
              loading="eager"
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

          {/* the real glass lens (WebGL); the ring above is its fallback */}
          <canvas className="tt-tj-lens" aria-hidden="true" />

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
