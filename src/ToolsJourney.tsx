import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger } from "./scroll";
import { AppTile, type AppId } from "./AppIcons";
import "./tools-journey.css";

const MOTION = "(prefers-reduced-motion: no-preference)";

/* Ten tiles around "Work in the tools you already trust." — x/y are the tile
   centre in % of the stage; m* are the phone positions, kept clear of the text. */
type Tile = { app: AppId; x: number; y: number; mx: number; my: number; s: number; d: number; r: number };
const TILES: Tile[] = [
  { app: "codex", x: 20.2, y: 16.5, mx: 17, my: 23, s: 1, d: 1.0, r: -6 },
  { app: "pencil", x: 35.5, y: 19.4, mx: 48, my: 18, s: 0.8, d: 0.7, r: 5 },
  { app: "claude", x: 78.5, y: 5.5, mx: 82, my: 21, s: 1, d: 1.25, r: 8 },
  { app: "codex", x: 78.5, y: 27, mx: 78, my: 35, s: 1, d: 0.9, r: 4 },
  { app: "figma", x: 93.2, y: 40, mx: 84, my: 68, s: 1, d: 1.15, r: -5 },
  { app: "blocks", x: 10.2, y: 55.5, mx: 15, my: 37, s: 0.78, d: 0.8, r: -8 },
  { app: "claude", x: 21.8, y: 54, mx: 18, my: 66, s: 1, d: 1.05, r: 6 },
  { app: "pencil", x: 73.6, y: 59.4, mx: 58, my: 80, s: 0.8, d: 0.75, r: -4 },
  { app: "figma", x: 32, y: 80.4, mx: 25, my: 88, s: 1, d: 1.2, r: 7 },
  { app: "blocks", x: 79, y: 90, mx: 84, my: 92, s: 0.78, d: 0.95, r: -6 },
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
  return c.toDataURL("image/png");
}

function Line({ text, cls = "" }: { text: string; cls?: string }) {
  return (
    <span className={`tt-tj-line ${cls}`.trim()}>
      <span className="tt-tj-line-in">{text}</span>
    </span>
  );
}

function Icons({ inner = false }: { inner?: boolean }) {
  return (
    <div className={inner ? "tt-tj-icons tt-tj-icons--in" : "tt-tj-icons"} aria-hidden="true">
      {TILES.map((t, i) => (
        <span
          key={i}
          className="tt-tj-tile"
          data-i={i}
          style={
            {
              "--x": t.x,
              "--y": t.y,
              "--mx": t.mx,
              "--my": t.my,
              "--s": t.s,
            } as React.CSSProperties
          }
        >
          <AppTile app={t.app} uid={`${inner ? "in" : "out"}${i}`} />
        </span>
      ))}
    </div>
  );
}

/* ==========================================================================
   TOOLS JOURNEY — a black "not another agency" intro, then a card of the
   night mountains that opens to full screen and pins. Lines rise through a
   mask, the app tiles float in around "the tools you already trust", a glass
   lens sweeps them up and condenses into the Trinity app tile, and the night
   turns to day as the section lets go.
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
      const lens = q(".tt-tj-lens")[0] as HTMLElement;
      const glow = q(".tt-tj-glow")[0] as HTMLElement;
      const inner = q(".tt-tj-icons--in")[0] as HTMLElement;
      const outerTiles = q(".tt-tj-icons:not(.tt-tj-icons--in) .tt-tj-tile") as HTMLElement[];
      const innerTiles = q(".tt-tj-icons--in .tt-tj-tile") as HTMLElement[];
      const lensBg = q(".tt-tj-lens-bg")[0] as HTMLElement;
      const ORDER = [3, 7, 0, 5, 9, 2, 6, 1, 8, 4];
      const T = (i: number) => TILES[i % TILES.length];
      const phone = () => window.innerWidth <= 700;
      const disp = el.querySelector("#tt-tj-liquid feDisplacementMap") as SVGElement;
      const turb = el.querySelector("#tt-tj-liquid feTurbulence") as SVGElement;
      const welcome = q(".tt-tj-welcome")[0] as HTMLElement;
      const ship = q(".tt-tj-ship .tt-tj-ch") as HTMLElement[];
      const warpImgs = el.querySelectorAll("#tt-tj-warp feImage");
      const warpDisp = el.querySelectorAll("#tt-tj-warp feDisplacementMap");
      warpImgs[0]?.setAttribute("href", warpMap("twirl"));
      warpImgs[1]?.setAttribute("href", warpMap("bulge"));

      /* ---------- 1. the card opens to full screen ---------- */
      gsap.set(stage, { clipPath: "inset(3% 16% 0% 16% round 28px)" });
      gsap.set(".tt-tj-ring", { autoAlpha: 1, scale: 1 });
      gsap.set(welcome, { scaleX: 1.16, scaleY: 0.9, "--ab": 1 });
      const entry = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: scene,
          start: "top bottom",
          end: "top top",
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      entry
        .to(stage, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power1.inOut", duration: 1 }, 0)
        .to(".tt-tj-ring", { scale: 1.5, autoAlpha: 0, ease: "power1.in", duration: 0.75 }, 0.15)
        .to(welcome, { scaleX: 1, scaleY: 1, "--ab": 0, ease: "power2.out", duration: 0.8 }, 0.2)
        .fromTo(".tt-tj-bg-night", { scale: 1.12 }, { scale: 1, duration: 1 }, 0);

      /* ---------- 2. the pinned story ---------- */
      const lensState = { k: 0 };
      const clamp = gsap.utils.clamp(0, 1);
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const smooth = (t: number) => t * t * (3 - 2 * t);

      const drawLens = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const k = lensState.k;
        const huge = Math.hypot(w, h) * 1.35;
        const circle = Math.min(h * 0.94, w * 0.86);
        const squircle = Math.min(h * 0.8, w * 0.74);
        const tile = w < 700 ? Math.min(w * 0.58, h * 0.36) : Math.min(h * 0.43, w * 0.36);
        let size: number, radius: number, mag: number, rot: number, blur: number, bulge: number, twirl: number;
        if (k <= 1) {
          const t = smooth(clamp(k));
          size = lerp(huge, circle, t);
          radius = 50;
          mag = lerp(1.0, 0.8, t);
          rot = lerp(0, 4, t);
          blur = 0;
          bulge = lerp(0.04, 0.3, t);
          twirl = lerp(0, 0.05, t);
        } else if (k <= 2) {
          const t = smooth(k - 1);
          size = lerp(circle, squircle, t);
          radius = lerp(50, 33, t);
          mag = lerp(0.8, 0.72, t);
          rot = lerp(4, 16, t);
          blur = lerp(0, 1, t);
          bulge = lerp(0.3, 0.42, t);
          twirl = lerp(0.05, 0.5, t);
        } else {
          const t = smooth(clamp(k - 2));
          size = lerp(squircle, tile, t);
          radius = lerp(33, 23, t);
          mag = lerp(0.72, 0.62, t);
          rot = lerp(16, 34, t);
          blur = lerp(1, 5, t);
          bulge = lerp(0.42, 0.32, t);
          twirl = lerp(0.5, 0.8, t);
        }
        warpDisp[0]?.setAttribute("scale", twirl.toFixed(3));
        warpDisp[1]?.setAttribute("scale", bulge.toFixed(3));
        lens.style.setProperty("--ls", size.toFixed(1) + "px");
        lens.style.setProperty("--lr", radius.toFixed(2) + "%");
        glow.style.setProperty("--ls", size.toFixed(1) + "px");
        glow.style.setProperty("--lr", radius.toFixed(2) + "%");
        inner.style.transform = `translate(-50%, -50%) scale(${mag.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
        inner.style.filter = `blur(${blur.toFixed(1)}px) saturate(${(1.2 + twirl * 0.6).toFixed(2)}) contrast(${(1 + twirl * 0.15).toFixed(2)})`;
        inner.style.width = w + "px";
        inner.style.height = h + "px";
        lensBg.style.width = w + "px";
        lensBg.style.height = h + "px";
        lensBg.style.transform = `translate(-50%, -50%) scale(${(1 + bulge * 0.4).toFixed(4)})`;
        lensBg.style.filter = `blur(${(blur * 0.6).toFixed(1)}px) saturate(1.3) brightness(1.12)`;
      };

      gsap.set(".tt-tj-built .tt-tj-line-in, .tt-tj-tools .tt-tj-line-in, .tt-tj-final .tt-tj-line-in", { yPercent: 115 });
      gsap.set(ship, { scale: 0.06, autoAlpha: 0.9 });
      gsap.set(".tt-tj-tile", {
        y: (i: number) => window.innerHeight * (0.7 + T(i).d * 0.55),
        rotate: (i: number) => T(i).r,
      });
      gsap.set(".tt-tj-icons", { autoAlpha: 1 });
      gsap.set(lens, { autoAlpha: 0 });
      gsap.set(glow, { autoAlpha: 0 });
      gsap.set(".tt-tj-cream", { opacity: 0 });
      gsap.set(".tt-tj-mark", { autoAlpha: 0, scale: 0.7 });
      gsap.set(".tt-tj-bg-day", { opacity: 0 });
      gsap.set(disp, { attr: { scale: 0 } });
      drawLens();

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: scene,
          start: "top top",
          end: () => "+=" + window.innerHeight * 6,
          scrub: 0.9,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: drawLens,
        },
      });

      // welcome leaves through the top mask
      tl.to(".tt-tj-welcome-wrap .tt-tj-line-in", { yPercent: -115, ease: "power2.in", duration: 0.7 }, 0.4)
        // "Built for brands" rises in, "that ship." grows from dots
        .to(".tt-tj-built .tt-tj-line-in", { yPercent: 0, ease: "power3.out", duration: 0.8 }, 1.1)
        .to(ship, { scale: 1, ease: "back.out(1.6)", duration: 0.55, stagger: 0.045 }, 1.55)
        .to(".tt-tj-built .tt-tj-line-in", { yPercent: -115, ease: "power2.in", duration: 0.7, stagger: 0.08 }, 3.0)
        // tiles scroll up from below the fold, each at its own depth (parallax),
        // and keep climbing — slowing as the glass arrives
        .to(".tt-tj-tile", {
          y: 0,
          rotate: (i: number) => T(i).r * 0.35,
          ease: "none",
          duration: 2.2,
          stagger: (i: number) => ORDER[i % ORDER.length] * 0.025,
        }, 3.2)
        .to(".tt-tj-tools .tt-tj-line-in", { yPercent: 0, ease: "power3.out", duration: 0.8, stagger: 0.08 }, 3.9)
        .to(".tt-tj-tile", {
          y: (i: number) => -window.innerHeight * 0.1 * T(i).d,
          rotate: (i: number) => T(i).r * -0.25,
          ease: "power2.out",
          duration: 2.6,
        }, 5.65)
        // liquid exit of the line
        .set(".tt-tj-tools", { filter: "url(#tt-tj-liquid)" }, 5.5)
        .to(disp, { attr: { scale: 46 }, ease: "power2.in", duration: 0.8 }, 5.5)
        .to(turb, { attr: { baseFrequency: "0.012 0.06" }, duration: 0.8 }, 5.5)
        .to(".tt-tj-tools .tt-tj-line-in", { yPercent: -60, autoAlpha: 0, ease: "power2.in", duration: 0.8, stagger: 0.06 }, 5.55)
        // the glass lens sweeps in and gathers the tiles
        .to(lens, { autoAlpha: 1, duration: 0.35 }, 5.8)
        .to(lensState, { k: 1, duration: 1.0, ease: "power1.inOut", onUpdate: drawLens }, 5.8)
        .to(outerTiles, { autoAlpha: 0, duration: 0.3 }, 6.0)
        .to(lensState, { k: 2, duration: 0.9, ease: "power1.inOut", onUpdate: drawLens }, 6.8)
        // inside the glass they swirl inward and swell into a blur of colour
        .to(innerTiles, {
          left: (i: number) => (50 + ((phone() ? T(i).mx : T(i).x) - 50) * 0.2) + "%",
          top: (i: number) => (50 + ((phone() ? T(i).my : T(i).y) - 50) * 0.2) + "%",
          scale: 1.55,
          ease: "power2.inOut",
          duration: 2.2,
        }, 6.1)
        .to(lensState, { k: 3, duration: 0.9, ease: "power2.inOut", onUpdate: drawLens }, 7.7)
        // it settles as the Trinity tile
        .to(glow, { autoAlpha: 1, duration: 0.6 }, 7.7)
        .to(".tt-tj-cream", { opacity: 0.6, duration: 0.6 }, 8.0)
        .to(".tt-tj-mark", { autoAlpha: 1, scale: 1, ease: "back.out(1.4)", duration: 0.6 }, 8.0)
        .to(".tt-tj-final .tt-tj-line-in", { yPercent: 0, ease: "power3.out", duration: 0.7 }, 8.2)
        // night turns to day
        .to(".tt-tj-bg-day", { opacity: 1, duration: 0.9 }, 9.2)
        .to(".tt-tj-stars", { opacity: 0, duration: 0.6 }, 9.2)
        .to(glow, { autoAlpha: 0, duration: 0.7 }, 9.3)
        .to(".tt-tj-cream", { opacity: 1, duration: 0.7 }, 9.3)
        .to(inner, { opacity: 0, duration: 0.6 }, 9.4)
        .to({}, { duration: 0.6 }, 10.1);

      const onResize = () => drawLens();
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    });

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, []);

  const shipText = "that ship.";

  return (
    <section ref={root} className="tt-tj" data-section="Tools" aria-label="Built with the tools you trust">
      {/* black intro */}
      <div className="tt-tj-intro wrap">
        <div className="tt-tj-intro-apps" data-reveal-stagger>
          <AppTile app="figma" uid="intro-f" />
          <AppTile app="claude" uid="intro-c" />
          <AppTile app="codex" uid="intro-x" />
        </div>
        <h2 className="tt-tj-intro-title" data-reveal>
          Not another web agency.
        </h2>
        <p className="tt-tj-intro-copy" data-reveal>
          We design in Figma and build with Claude and Codex — the same tools the best product
          teams trust — so your site ships fast, stays fast and is fully yours. No templates. No
          hidden fees.
        </p>
        <p className="tt-tj-intro-note" data-reveal>
          Let&apos;s build it together.
        </p>
        <div data-reveal>
          <Link to="/project" className="tt-tj-cta">
            Start a Project <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* pinned scene */}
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

          <span className="tt-tj-ring" aria-hidden="true" />

          <Icons />

          <span className="tt-tj-glow" aria-hidden="true" />
          <div className="tt-tj-lens" aria-hidden="true">
            <div className="tt-tj-warp">
              <img className="tt-tj-lens-bg" src="/brand/hero-mountain-night.webp" alt="" loading="lazy" decoding="async" />
              <Icons inner />
            </div>
            <span className="tt-tj-cream" />
            <span className="tt-tj-mark" />
            <span className="tt-tj-rim" />
          </div>

          <div className="tt-tj-copy">
            <h3 className="tt-tj-text tt-tj-welcome-wrap">
              <span className="tt-tj-welcome">
                <Line text="Welcome to Trinity Tech." />
              </span>
            </h3>
            <h3 className="tt-tj-text tt-tj-built">
              <Line text="Built for brands" />
              <span className="tt-tj-line tt-tj-ship">
                <span className="tt-tj-line-in">
                  {shipText.split("").map((c, i) => (
                    <span key={i} className="tt-tj-ch">
                      {c === " " ? " " : c}
                    </span>
                  ))}
                </span>
              </span>
            </h3>
            <h3 className="tt-tj-text tt-tj-tools">
              <Line text="Work in the tools" />
              <Line text="you already trust." />
            </h3>
            <h3 className="tt-tj-text tt-tj-final">
              <Line text="Your vision. Our code." />
            </h3>
          </div>

          <svg className="tt-tj-defs" width="0" height="0" aria-hidden="true">
            <filter id="tt-tj-liquid" x="-20%" y="-40%" width="140%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.006 0.03" numOctaves="2" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" />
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
              <feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="twirlRaw" />
              <feGaussianBlur in="twirlRaw" stdDeviation="0.006" result="twirl" />
              <feDisplacementMap in="SourceGraphic" in2="twirl" scale="0" xChannelSelector="R" yChannelSelector="G" result="swirled" />
              <feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="bulgeRaw" />
              <feGaussianBlur in="bulgeRaw" stdDeviation="0.006" result="bulge" />
              <feDisplacementMap in="swirled" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="warped" />
              <feGaussianBlur in="warped" stdDeviation="0.0018" />
            </filter>
          </svg>
        </div>
      </div>
    </section>
  );
}
