import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger } from "./scroll";
import { AppTile, type AppId } from "./AppIcons";
import "./tools-journey.css";

const MOTION = "(prefers-reduced-motion: no-preference)";

/* Ten tiles scattered loosely around the headline — x/y are the tile centre
   in % of the hero; m* are the phone positions, kept clear of the text. */
type Tile = { app: AppId; x: number; y: number; mx: number; my: number; s: number; d: number };
const TILES: Tile[] = [
  // left side
  { app: "codex", x: 20.2, y: 18, mx: 17, my: 24, s: 1, d: 1.0 },
  { app: "pencil", x: 35.5, y: 21, mx: 45, my: 30, s: 0.8, d: 0.82 },
  { app: "blocks", x: 10.2, y: 55.5, mx: 13, my: 40, s: 0.78, d: 0.9 },
  { app: "claude", x: 21.8, y: 54, mx: 18, my: 66, s: 1, d: 1.08 },
  { app: "github", x: 32, y: 80.4, mx: 27, my: 86, s: 1, d: 1.18 },
  // right side
  { app: "supabase", x: 66, y: 14, mx: 76, my: 60, s: 0.9, d: 1.12 },
  { app: "vscode", x: 78.5, y: 30, mx: 72, my: 38, s: 1, d: 0.94 },
  { app: "figma", x: 93.2, y: 46, mx: 86, my: 70, s: 1, d: 1.15 },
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
  return c.toDataURL("image/png");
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
   TOOLS HERO — a full-screen hero on the night landscape. When it reaches
   the top of the screen it plays one continuous ~5.4s sequence:

   0.0–0.7  icons are pulled inward at their own speeds; the headline bends
            and lets go
   0.7–1.4  a glass lens opens at the centre, takes the icons in, warps them
            round its curved edge (pink-purple rim, rainbow refraction), turns
            from a circle into a rounded square and drops to an app tile
   1.4–2.4  the Trinity mark appears in the tile, the tagline comes up, the
            colour settles into milky frosted glass with a warm edge glow
   2.4–4.2  hold — only the light round the tile's edge moves
   4.2–     the landscape turns from midnight blue to peach daylight

   Then the page scrolls on into a cream section; the small preview card in
   the top-right corner stays pinned through both.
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
      const outer = q(".tt-tj-icons:not(.tt-tj-icons--in)")[0] as HTMLElement;
      const lensBg = q(".tt-tj-lens-bg")[0] as HTMLElement;
      const head = q(".tt-tj-head")[0] as HTMLElement;
      const bend = el.querySelector("#tt-tj-liquid feDisplacementMap") as SVGElement;
      const warpImgs = el.querySelectorAll("#tt-tj-warp feImage");
      const warpDisp = el.querySelectorAll("#tt-tj-warp feDisplacementMap");
      warpImgs[0]?.setAttribute("href", warpMap("twirl"));
      warpImgs[1]?.setAttribute("href", warpMap("bulge"));

      const small = () => window.innerWidth <= 700;
      const N = TILES.length;
      const px = (i: number) => (small() ? TILES[i % N].mx : TILES[i % N].x);
      const py = (i: number) => (small() ? TILES[i % N].my : TILES[i % N].y);

      /* ---- the glass ---- */
      const lensState = { k: 0, ca: 1 };
      const clamp = gsap.utils.clamp(0, 1);
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

      const drawLens = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const k = lensState.k;
        const circle = small() ? Math.min(w * 0.92, h * 0.6) : Math.min(h * 0.96, w * 0.8);
        const squircle = circle * 0.8;
        const tile = small() ? Math.min(w * 0.56, h * 0.32) : Math.min(h * 0.42, w * 0.34);
        let size: number, radius: number, mag: number, blur: number, bulge: number, twirl: number, ca: number;
        if (k <= 1) {
          const t = clamp(k);
          size = lerp(circle * 0.12, circle, t);
          radius = 50;
          mag = 1;
          blur = 0;
          bulge = lerp(0.3, 0.34, t);
          twirl = lerp(0, 0.04, t);
          ca = lerp(0.008, 0.01, t);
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
        warpDisp[0]?.setAttribute("scale", twirl.toFixed(3));
        warpDisp[1]?.setAttribute("scale", bulge.toFixed(3));
        warpDisp[2]?.setAttribute("scale", ca.toFixed(4));
        warpDisp[3]?.setAttribute("scale", (-ca).toFixed(4));
        for (const node of [lens, glow]) {
          node.style.setProperty("--lw", size.toFixed(1) + "px");
          node.style.setProperty("--lh", size.toFixed(1) + "px");
          node.style.setProperty("--lr", radius.toFixed(2) + "%");
        }
        inner.style.width = w + "px";
        inner.style.height = h + "px";
        inner.style.transform = `translate(-50%, -50%) scale(${mag.toFixed(4)})`;
        inner.style.filter = `blur(${blur.toFixed(1)}px) saturate(${(1.2 + twirl * 0.5).toFixed(2)})`;
        lensBg.style.width = w + "px";
        lensBg.style.height = h + "px";
        lensBg.style.transform = `translate(-50%, -50%) scale(${(mag * 1.04).toFixed(4)})`;
      };

      /* ---- opening state ---- */
      gsap.set(outer, { autoAlpha: 1 });
      gsap.set(inner, { autoAlpha: 1 });
      gsap.set(".tt-tj-tile", { x: 0, y: 0, scale: 1 });
      gsap.set(head, { autoAlpha: 1, scaleY: 1, filter: "none" });
      gsap.set(".tt-tj-tag .tt-tj-line-in", { yPercent: 110 });
      gsap.set(lens, { autoAlpha: 0, scale: 1 });
      gsap.set(glow, { autoAlpha: 0 });
      gsap.set(".tt-tj-frost", { opacity: 0 });
      gsap.set(".tt-tj-mark", { autoAlpha: 0, scale: 0.94 });
      gsap.set(".tt-tj-bg-day", { opacity: 0 });
      gsap.set(".tt-tj-stars", { opacity: 0.8 });
      gsap.set(bend, { attr: { scale: 0 } });
      el.classList.remove("is-alive");
      drawLens();

      /* ---- the sequence (time-based, plays once) ---- */
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });

      // 0.0–0.7: pulled inward at slightly different speeds; the headline bends away
      tl.to(".tt-tj-tile", {
        left: (i: number) => 50 + (px(i) - 50) * 0.16 + "%",
        top: (i: number) => 46 + (py(i) - 50) * 0.22 + "%",
        scale: 1.15,
        ease: "power2.in",
        duration: (i: number) => 1.0 * TILES[i % N].d,
      }, 0.12)
        .set(head, { filter: "url(#tt-tj-liquid)" }, 0.15)
        .to(bend, { attr: { scale: 34 }, ease: "power2.in", duration: 0.5 }, 0.15)
        .to(head, { scaleY: 0.9, autoAlpha: 0, ease: "power2.in", duration: 0.5 }, 0.2)

        // 0.7–1.4: the glass opens, takes the icons, rounds off and drops to a tile
        .set(lens, { autoAlpha: 1 }, 0.62)
        .to(lensState, { k: 1, duration: 0.36, ease: "power2.out", onUpdate: drawLens }, 0.62)
        .to(lensState, { k: 2, duration: 0.2, ease: "none", onUpdate: drawLens }, 0.98)
        .to(outer, { autoAlpha: 0, duration: 0.12 }, 1.08)
        .to(lensState, { k: 3, duration: 0.24, ease: "power2.in", onUpdate: drawLens }, 1.18)
        .to(glow, { autoAlpha: 1, duration: 0.5, ease: "power1.out" }, 1.25)

        // 1.4–2.4: mark and tagline; rainbow → milky frost; soft settle, no bounce
        .fromTo(lens, { scale: 1.035 }, { scale: 1, duration: 0.7, ease: "power3.out" }, 1.42)
        .to(".tt-tj-mark", { autoAlpha: 1, scale: 1, duration: 0.6, ease: "power3.out" }, 1.45)
        .to(".tt-tj-frost", { opacity: 1, duration: 0.8, ease: "power1.inOut" }, 1.45)
        .to(inner, { autoAlpha: 0, duration: 0.8, ease: "power1.inOut" }, 1.5)
        .to(lensState, { ca: 0, duration: 0.8, onUpdate: drawLens }, 1.45)
        .to(".tt-tj-tag .tt-tj-line-in", { yPercent: 0, duration: 0.7, ease: "power3.out" }, 1.75)

        // 2.4–4.2: hold — only the edge light moves (CSS)
        .call(() => el.classList.add("is-alive"), undefined, 2.4)

        // ~4.2: midnight blue → peach daylight, same camera
        .to(".tt-tj-bg-day", { opacity: 1, duration: 1.2, ease: "sine.inOut" }, 4.2)
        .to(".tt-tj-stars", { opacity: 0, duration: 0.9, ease: "sine.inOut" }, 4.2);

      // hold the hero briefly at the top while it plays, then let the page scroll on
      const start = () => {
        if (tl.progress() === 0 && !tl.isActive()) tl.play();
      };
      ScrollTrigger.create({
        trigger: scene,
        start: "top top",
        end: () => "+=" + window.innerHeight * 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onEnter: start,
        onLeave: start,
        onRefresh: drawLens,
      });

      const onResize = () => drawLens();
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        el.classList.remove("is-alive");
      };
    });

    ScrollTrigger.refresh();
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="tt-tj" data-section="Tools" aria-label="Built with the tools you trust">
      {/* the small preview card, pinned through the hero and the cream section */}
      <div className="tt-tj-rail">
        <aside className="tt-tj-card" aria-label="Start a project">
          <img
            className="tt-tj-card-img"
            src="/brand/hero-mountain-1000.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
          <p className="tt-tj-card-title">Have a project in mind?</p>
          <p className="tt-tj-card-sub">Tell us what you&apos;re building.</p>
          <Link to="/project" className="tt-tj-card-btn">
            Start a Project
          </Link>
        </aside>
      </div>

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
            <h2 className="tt-tj-text tt-tj-head">
              <span>Work in the tools</span>
              <span>you already trust.</span>
            </h2>
            <p className="tt-tj-text tt-tj-tag">
              <span className="tt-tj-line">
                <span className="tt-tj-line-in">Your vision. Our code.</span>
              </span>
            </p>
          </div>

          <svg className="tt-tj-defs" width="0" height="0" aria-hidden="true">
            <filter id="tt-tj-liquid" x="-20%" y="-40%" width="140%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.008 0.045" numOctaves="2" seed="7" />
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
              <feDisplacementMap in="warped" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="outR" />
              <feDisplacementMap in="warped" in2="bulge" scale="0" xChannelSelector="R" yChannelSelector="G" result="outB" />
              <feColorMatrix in="outR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feColorMatrix in="warped" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="outB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
              <feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rgb" />
              <feGaussianBlur in="rgb" stdDeviation="0.0018" />
            </filter>
          </svg>
        </div>
      </div>

      {/* cream section revealed as the hero scrolls away */}
      <div className="tt-tj-story">
        <div className="tt-tj-story-in wrap">
          <figure className="tt-tj-story-img" data-reveal>
            <img src="/brand/scenes/team.webp" alt="The Trinity Tech team planning a build together" loading="lazy" decoding="async" />
          </figure>
          <div className="tt-tj-story-copy">
            <h2 className="tt-tj-story-title" data-reveal>
              Not another web agency.
            </h2>
            <p className="tt-tj-story-text" data-reveal>
              We design in Figma and build with Claude and Codex — the same tools the best product
              teams trust — so your site ships fast, stays fast and is fully yours. No templates. No
              hidden fees.
            </p>
            <p className="tt-tj-story-note" data-reveal>
              Let&apos;s build it together.
            </p>
            <div data-reveal>
              <Link to="/project" className="tt-tj-cta">
                Start a Project <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
