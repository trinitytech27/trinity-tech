import { T } from "./locale";
import { useLanguage } from "./ThemeControl";
import { useLayoutEffect, useRef } from "react";

import { gsap, ScrollTrigger } from "./scroll";
import { AppTile, type AppId } from "./AppIcons";
import { TRINITY_MARK_PATH } from "./trinityMark";
import { buildAtlas, createLens, type Lens, type LensTile } from "./glassLens";
import "./tools-journey.css";

const MOTION = "(prefers-reduced-motion: no-preference)";

/* Ten tiles scattered loosely around the headline — x/y are the tile centre
   in % of the hero; m* are the phone positions, kept clear of the text. */
type Tile = { app: AppId; x: number; y: number; mx: number; my: number; s: number; d: number };
const TILES: Tile[] = [
  // left side
  { app: "codex", x: 20.2, y: 15, mx: 17, my: 6, s: 1, d: 1.0 },
  { app: "pencil", x: 35.5, y: 19, mx: 45, my: 10, s: 0.8, d: 0.82 },
  { app: "blocks", x: 9.2, y: 57, mx: 13, my: 25, s: 0.78, d: 0.9 },
  { app: "claude", x: 21.8, y: 54, mx: 18, my: 58, s: 1, d: 1.08 },
  { app: "github", x: 32, y: 86, mx: 27, my: 86, s: 1, d: 1.18 },
  // right side
  { app: "supabase", x: 69, y: 12, mx: 76, my: 56, s: 0.9, d: 1.12 },
  { app: "vscode", x: 83, y: 27, mx: 78, my: 20, s: 1, d: 0.94 },
  { app: "figma", x: 92, y: 45, mx: 86, my: 70, s: 1, d: 1.15 },
  { app: "tailwind", x: 73.6, y: 61, mx: 56, my: 76, s: 0.8, d: 0.86 },
  { app: "vercel", x: 80, y: 94, mx: 82, my: 94, s: 0.78, d: 1.04 },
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
      const q = <T extends Element>(selector: string) => el.querySelector<T>(selector)!;
      const scene = q<HTMLElement>(".tt-tj-scene");
      const stage = q<HTMLElement>(".tt-tj-stage");
      const bg = q<HTMLElement>(".tt-tj-bg");
      const icons = q<HTMLElement>(".tt-tj-icons");
      const tiles = Array.from(el.querySelectorAll<HTMLElement>(".tt-tj-tile"));
      const glass = q<HTMLElement>(".tt-tj-glass");
      const ring = q<SVGRectElement>(".tt-tj-ring");
      const halo = q<SVGRectElement>(".tt-tj-halo");
      const ringSvg = q<SVGSVGElement>(".tt-tj-ringsvg");
      const logo = q<HTMLElement>(".tt-tj-logo");
      const mark = q<HTMLElement>(".tt-tj-mark");
      const frost = q<HTMLElement>(".tt-tj-frost");
      const glow = q<HTMLElement>(".tt-tj-glow");
      const welcome = q<HTMLElement>(".tt-tj-welcome");
      const welcomeIn = q<HTMLElement>(".tt-tj-welcome-in");
      const promise = q<HTMLElement>(".tt-tj-promise");
      const head = q<HTMLElement>(".tt-tj-head");
      const tag = q<HTMLElement>(".tt-tj-tag");
      const tagLine = q<HTMLElement>(".tt-tj-tag .tt-tj-line-in");
      const day = q<HTMLImageElement>(".tt-tj-bg-day");
      const stars = q<HTMLElement>(".tt-tj-stars");
      const lensCanvas = q<HTMLCanvasElement>(".tt-tj-lens");
      const nightImg = q<HTMLImageElement>(".tt-tj-bg-night");
      const controlled = [icons, ...tiles, glass, ringSvg, logo, frost, mark, glow, welcome, promise, head, tag, tagLine, day, stars, lensCanvas];
      const originalStyles = controlled.map(node => node.getAttribute("style"));

      const clamp = (x: number) => Math.max(0, Math.min(1, x));
      const mix = (a: number, b: number, k: number) => a + (b - a) * k;
      const ramp = (a: number, b: number, p: number) => clamp((p - a) / (b - a));
      const smooth = (a: number, b: number, p: number) => {
        const k = ramp(a, b, p);
        return k * k * (3 - 2 * k);
      };
      const easeOut = (a: number, b: number, p: number) => 1 - (1 - ramp(a, b, p)) ** 3;
      const setOpacity = (node: HTMLElement | SVGElement, value: number) => {
        node.style.opacity = String(value);
        node.style.visibility = value > 0.001 ? "visible" : "hidden";
      };
      const move = (node: HTMLElement, x: number, y: number, scale = 1) => {
        node.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
      };

      // The colourful clustered glass has a fixed composition. Every tile keeps
      // its orientation while moving from its original position into the lens.
      // Keep the irregular scattered arrangement seen in the reference.
      // The slots are an organic mosaic, never a circular carousel.
      // Measured from the three supplied phone reference frames (720px wide).
      // Upper: Codex, pencil, blocks, VS Code; lower: Claude, Supabase,
      // Figma, Tailwind, GitHub and Vercel. Not rim-mounted icons.
      // x/y are offsets from the lens centre in viewport-width units.
      const mobileFrames = [
        { p: .325, diameter: 1.65, aspect: 1, tools: [
          [-.31,-.415,.084,-.12],[-.142,-.326,.074,0],[-.369,-.121,.075,0],
          [-.312,.386,.091,.10],[-.20,.639,.075,.14],[.278,.294,.086,0],
          [.25,-.163,.094,0],[.328,.453,.077,-.14],[.126,.586,.067,-.08],[.24,.66,.057,-.12]
        ] },
        { p: .425, diameter: 1.25, aspect: .96, tools: [
          [-.236,-.356,.101,-.15],[-.05,-.28,.102,0],[-.294,-.111,.098,0],
          [-.232,.336,.109,.10],[-.14,.527,.077,.12],[.215,.264,.105,-.03],
          [.187,-.146,.124,-.02],[.261,.385,.091,-.13],[.046,.478,.083,-.08],[.174,.543,.067,-.12]
        ] },
        { p: .515, diameter: 1.085, aspect: .85, tools: [
          [-.181,-.278,.127,-.14],[-.031,-.217,.128,0],[-.214,-.081,.121,0],
          [-.168,.276,.132,.09],[-.106,.452,.070,.12],[.171,.203,.122,0],
          [.122,-.128,.149,-.025],[.201,.328,.106,-.13],[.032,.403,.108,-.08],[.142,.46,.071,-.12]
        ] },
      ];
      const mobileFrame = (p: number) => {
        const i = p < mobileFrames[1].p ? 0 : 1;
        const a = mobileFrames[i], b = mobileFrames[i+1];
        const t = smooth(a.p,b.p,p);
        return {
          diameter: mix(a.diameter,b.diameter,t),
          aspect: mix(a.aspect,b.aspect,t),
          tools: a.tools.map((tool,i) => tool.map((v,j) => mix(v,b.tools[i][j],t)))
        };
      };
      const cluster = [
        [-.32, -.33, .25], [-.06, -.29, .27], [-.34, .32, .25],
        [-.27, -.01, .29], [-.40, .40, .17], [.36, -.35, .23],
        [.30, -.16, .27], [.34, .22, .28], [-.02, .27, .27],
        [.44, .43, .16],
      ];
      let w = stage.clientWidth;
      let h = stage.clientHeight;
      let base = logo.offsetWidth;
      let widths = tiles.map(tile => tile.offsetWidth);
      let phone = window.innerWidth <= 700;
      let lens: Lens | null = null;
      let lensReady = false;
      let lensLive = false;
      let disposed = false;
      let prepared = false;
      let progress = 0;
      let navHeight = 0;
      let dockClearance = 0;
      let lastP = -1;
      let lastLens = false;
      let idleId = 0;
      let timeoutId = 0;
      let observer: IntersectionObserver | null = null;
      const lensTiles: LensTile[] = tiles.map(() => ({ x: 0, y: 0, half: 1, rot: 0, alpha: 0 }));
      const metrics = () => {
        w = stage.clientWidth;
        h = stage.clientHeight;
        phone = window.innerWidth <= 700;
        base = logo.offsetWidth || Math.min(w * .56, h * .47);
        widths = tiles.map(tile => tile.offsetWidth);
        navHeight = Math.min(h * .30, document.querySelector<HTMLElement>(".scrapbook-header")?.offsetHeight || 0);
        dockClearance = phone ? (document.querySelector<HTMLElement>(".tt-mobile-dock")?.offsetHeight || 52) + 18 : 0;
        lastP = -1;
        lens?.resize(w, h);
      };

      // The reference's film holds the icons on screen before the very large
      // glass circle arrives. The mark emerges *inside* the colourful glass,
      // which then whitens into the same solid tile. No independently sized
      // logo layers, no rotation, and no second silhouette at the handoff.
      const render = (raw: number) => {
        progress = clamp(raw);
        // Stop on the requested frosted frame. The remaining scroll only
        // holds this identical logo before the scene naturally releases.
        const p = Math.min(progress * .80, .74);
        const canRenderLens = lensReady && !!lens?.ready();
        if (p === lastP && canRenderLens === lastLens) return;
        lastP = p;
        lastLens = canRenderLens;
        const cx = w * .5;
        const cy = phone ? navHeight + (h-navHeight-dockClearance)*.49 : h*.50;
        // Restore the broad, off-screen VIBR lens, but trim its starting
        // diameter slightly. Only the top navigation remains unobstructed.
        const outer = phone ? Math.min(w * 1.54, (h-navHeight-dockClearance)*.94) : Math.min(w * .98, h * 1.72);
        const circle = phone ? Math.min(w * .96, (h-navHeight-dockClearance)*.73) : Math.min(outer * .87, h * 1.47);
        const square = phone ? Math.min(w * .87, circle * .98) : Math.min(w * .65, h * .71, circle * .95);
        const settled = Math.min(base, square * .90);
        const targetRadius = .5;
        let size = outer;
        let radius = .5;
        if (p < .50) size = mix(outer, circle, smooth(phone ? .275 : .425, .50, p));
        else if (p < .58) {
          const k = smooth(.50, .58, p);
          size = mix(circle, square, k);
          radius = mix(.5, targetRadius, k);
        } else {
          size = mix(square, settled, smooth(.58, .70, p));
          radius = targetRadius;
        }
        const frame = mobileFrame(p);
        const refUnit = phone ? Math.min(w, (h-navHeight-dockClearance)/1.65) : w;
        const gather = smooth(.515,.68,p);
        let lensW = size, lensH = size;
        if (phone) {
          // Same fixed centre across all frames. The lens shrinks and
          // narrows, rather than sweeping down from the header.
          const target = frame.diameter * refUnit;
          size = mix(target, settled, gather);
          lensH = size;
          lensW = mix(target * frame.aspect, settled, gather);
        }
        const lensCy = cy;
        const lensStart = phone ? .275 : .425;
        const zoom = phone ? 1 : mix(1, 1.72, smooth(.445, .59, p));
        const capture = phone ? gather : smooth(.425,.585,p);
        const lensAlpha = smooth(lensStart, phone ? .31 : .452, p) * (1 - smooth(.71, .74, p));
        const lensActive = canRenderLens && p > lensStart && p < .74;
        el.classList.toggle("has-lens", canRenderLens);
        const tileFade = 1 - smooth(phone ? .57 : .69, .74, p);
        const outsideClip = phone ? 1 : smooth(.425,.452,p);

        // Text uses the same central rhythm as the reference's scroll film.
        setOpacity(welcome, 1 - smooth(.055, .135, p));
        move(welcome, 0, -h * .045 * smooth(.055, .135, p));
        setOpacity(promise, smooth(.10, .16, p) * (1 - smooth(.22, .29, p)));
        move(promise, 0, mix(h * .035, 0, smooth(.10, .16, p)) - h * .03 * smooth(.22, .29, p));
        for(const line of [welcome,promise,head]) line.style.top = phone ? cy+"px" : "50%";
        const textRefract = phone ? smooth(.392,.552,p) : smooth(.382,.425,p);
        setOpacity(head, smooth(.265, .325, p) * (1 - textRefract));
        if (phone) head.style.transform = "translate3d(0,0,0)";
        else head.style.transform = `translate3d(0,${mix(h * .04, 0, easeOut(.265, .325, p)) - textRefract * h * .035}px,0) scale(${1 - .07 * textRefract},${1 + .27 * textRefract})`;

        // Cache all tile positions in one pass, rather than reading GSAP/DOM
        // transforms every frame. This also gives the non-WebGL fallback an
        // identical flight path and avoids a blank scene on slow GPUs.
        const domVisible = !lensActive && p < .74;
        icons.style.visibility = domVisible ? "visible" : "hidden";
        icons.style.opacity = domVisible ? "1" : "0";
        for (let i = 0; i < tiles.length; i++) {
          const t = TILES[i];
          const px = phone ? t.mx : t.x;
          const py = phone ? t.my : t.y;
          const tw = widths[i] || 80;
          const cssX = w * px / 100;
          const cssY = h * py / 100;
          const bx = Math.max(tw / 2 + 12, Math.min(w - tw / 2 - 12, cssX));
          const top = navHeight + tw / 2 + 14;
          const bottom = Math.max(top, h - dockClearance - tw / 2 - 14);
          const by = mix(top, bottom, py / 100);
          const mobileX = bx;
          const stagger = (i % 5) * .008;
          const inAt = .265 + stagger;
          const arrived = easeOut(inAt, .38 + stagger, p);
          const fromLeft = phone ? mobileX < cx : px < 50;
          const startX = fromLeft ? -tw * .65 : w + tw * .65;
          const upperArc = py < 50;
          const startY = by + (upperArc ? -.11 : .11) * h;
          const flyX = mix(startX, mobileX, arrived);
          const flyY = mix(startY, by, arrived) + (phone ? (upperArc ? -.04 : .04) * h * Math.sin(Math.PI * arrived) : 0);
          const [gx, gy, gs] = cluster[i];
          // Pull each scattered icon directly into the shrinking glass.
          // Magnification is controlled by its depth; no radial formation.
          let tx = mix(flyX, cx + gx * size / zoom, capture);
          let ty = mix(flyY, lensCy + gy * size / zoom, capture);
          const targetHalf = Math.min(size * gs / zoom, square * gs / zoom * 1.18);
          let half = mix(tw * mix(.86, 1, arrived) / 2, targetHalf, capture);
          let alpha = smooth(inAt, inAt + .065, p) * tileFade;
          let rot = 0;
          if (phone) {
            const [fx, fy, fs, fr] = frame.tools[i];
            // Direct interpolation of the supplied layout, not a grid
            // or carousel. Each tile can tilt but the group never rotates.
            const entry = smooth(.265,.325,p);
            tx = cx + mix(fx * refUnit * (1.12 - .12*entry),fx*refUnit*.11,gather);
            ty = cy + mix(fy * refUnit,fy*refUnit*.11,gather);
            half = mix(fs*refUnit*mix(.8,1,entry),settled*.09,gather);
            rot = fr * (1-gather);
            alpha = entry * tileFade;
          }
          const tstate = lensTiles[i];
          tstate.x = tx; tstate.y = ty; tstate.half = half; tstate.alpha = alpha; tstate.rot = rot;
          if (domVisible) {
            move(tiles[i], tx - cssX, ty - cssY, half * 2 / tw);
            if(phone) tiles[i].style.transform += " rotate("+rot+"rad)";
            setOpacity(tiles[i], alpha);
          }
        }

        // Exactly the same geometry drives the lens, fallback rim, emblem and
        // frost. The T is revealed on top of the *one* glass, not a second tile.
        const tileScale = size / Math.max(base, 1);
        move(logo, 0, cy-h*.50, p >= .553 ? tileScale : 1);
        logo.style.borderRadius = `${radius * 100}%`;
        const markAlpha = smooth(.553, .68, p);
        const glassFinish = smooth(.665, .74, p);
        setOpacity(logo, Math.max(markAlpha, glassFinish) > .001 ? 1 : 0);
        setOpacity(mark, markAlpha);
        setOpacity(frost, glassFinish);
        setOpacity(glow, smooth(.67, .74, p));
        el.classList.toggle("is-alive", p >= .74);
        el.classList.remove("is-day");
        tag.style.top = `${Math.min(phone ? h-dockClearance-30 : h*.91, cy + size * .5 + (phone ? 24 : h * .065))}px`;
        setOpacity(tag, smooth(.605, .665, p));
        tagLine.style.transform = `translateY(${(1 - smooth(.605, .67, p)) * 105}%)`;
        day.style.opacity = "0";
        stars.style.opacity = ".8";

        lensCanvas.style.visibility = lensActive ? "visible" : "hidden";
        lensCanvas.style.clipPath = `inset(${navHeight}px 0 ${phone ? dockClearance : 0}px 0)`;
        ringSvg.style.clipPath = `inset(${navHeight}px 0 ${phone ? dockClearance : 0}px 0)`;
        if (lensActive && lens) {
          lensLive = true;
          const power = mix(.05, phone ? .28 : 1.27, smooth(lensStart, .49, p)) * mix(1, .55, smooth(.53, .73, p));
          lens.render({
            cx, cy: lensCy, hx: lensW / 2, hy: lensH / 2, rad: Math.min(lensW,lensH) * radius,
            power, twirl: 0,
            frost: smooth(phone ? .57 : .53, .745, p),
            alpha: lensAlpha,
            phase: p * 4.2,
            clip: outsideClip,
            zoom,
            glow: smooth(.51, .66, p) * (1 - smooth(.71, .74, p)),
          }, lensTiles);
          setOpacity(glass, 0);
          setOpacity(ringSvg, 0);
        } else {
          if (lensLive) lens?.clear();
          lensLive = false;
          // Keep the fallback smooth and reversible even before atlas loading
          // completes. The single frosted logo takes over at the same cue.
          const fade = canRenderLens ? 0 : lensAlpha;
          setOpacity(glass, fade);
          setOpacity(ringSvg, fade);
          if (fade > .001) {
            glass.style.width = glass.style.height = `${base}px`;
            glass.style.marginLeft = glass.style.marginTop = `${-base / 2}px`;
            glass.style.borderRadius = `${radius * 100}%`;
            move(glass, 0, lensCy-h*.50, tileScale);
            if (phone) glass.style.transform += " scaleX("+(lensW/lensH)+")";
            for (const node of [halo, ring]) {
              node.setAttribute("x", String(cx - lensW / 2));
              node.setAttribute("y", String(lensCy - lensH / 2));
              node.setAttribute("width", String(lensW));
              node.setAttribute("height", String(lensH));
              node.setAttribute("rx", String(Math.min(lensW,lensH) * radius));
            }
          }
        }
      };

      // Prepare the texture off the first paint, with a nearby-scene observer
      // as a fast path. The CSS fallback is always visible until ready.
      const refreshPhoto = () => {
        if (disposed || !lensReady || !lens || !nightImg.naturalWidth) return;
        lens.setBackground(nightImg, .78);
        lastP = -1;
        render(progress);
      };
      const prepare = () => {
        if (disposed || prepared) return;
        prepared = true;
        observer?.disconnect();
        if (idleId) window.cancelIdleCallback(idleId);
        if (timeoutId) window.clearTimeout(timeoutId);
        lens = createLens(lensCanvas, phone ? 1 : 1.25);
        if (!lens) return;
        const current = lens;
        const photo = nightImg.complete && nightImg.naturalWidth ? Promise.resolve(nightImg) : new Promise<HTMLImageElement>((resolve, reject) => {
          nightImg.addEventListener("load", () => resolve(nightImg), { once: true });
          nightImg.addEventListener("error", reject, { once: true });
        });
        Promise.all([buildAtlas(tiles.map(t => t.querySelector<HTMLElement>(".tt-app")!)), photo])
          .then(([atlas, img]) => {
            if (disposed || lens !== current) return;
            current.resize(w, h);
            current.setAtlas(atlas.canvas, atlas.cols);
            current.setBackground(img, .78);
            lensReady = true;
            lastP = -1;
            el.classList.add("has-lens");
            render(progress);
          })
          .catch(() => {
            if (disposed || lens !== current) return;
            current.destroy();
            lens = null;
            lensReady = false;
            lastP = -1;
            el.classList.remove("has-lens");
            render(progress);
          });
      };
      observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) prepare(); }, { rootMargin: "35% 0px" });
      observer.observe(scene);
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(prepare, { timeout: 1100 });
      else timeoutId = window.setTimeout(prepare, 100);
      nightImg.addEventListener("load", refreshPhoto);

      // Retain the branded frame opening and background parallax, then pin
      // the visual for the same approximately three-screen scroll distance.
      // Move the shared atmosphere gently during entry instead of opening
      // a second clipped photograph. No hard scene edges or duplicate Earth.
      const atmosphere = document.querySelector<HTMLElement>(".tt-global-earth");
      const atmosphericEntry = ScrollTrigger.create({
        trigger: scene, start: "top bottom", end: "top top",
        onUpdate: self => atmosphere?.style.setProperty("--tt-earth-zoom", String(1 + .04 * Math.sin(Math.PI * self.progress))),
        onLeave: () => atmosphere?.style.removeProperty("--tt-earth-zoom"),
        onLeaveBack: () => atmosphere?.style.removeProperty("--tt-earth-zoom"),
      });
            gsap.fromTo(welcomeIn, { y: 48, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, ease: "power2.out",
          scrollTrigger: { trigger: scene, start: "top 70%", end: "top 10%", scrub: true } });

      metrics();
      render(0);
      const driver = { p: 0 };
      const tl = gsap.to(driver, { p: 1, duration: 1, ease: "none", paused: true, onUpdate: () => render(driver.p) });
      const st = ScrollTrigger.create({
        trigger: scene, start: "top top", end: () => "+=" + window.innerHeight * (phone ? 1.6 : 2.1),
        pin: true, anticipatePin: 1, scrub: true, animation: tl,
        invalidateOnRefresh: true,
        onRefresh: () => { metrics(); render(driver.p); },
        onToggle: s => window.dispatchEvent(new CustomEvent("tt:cover", { detail: s.isActive })),
      });
      const onResize = () => { metrics(); render(driver.p); };
      window.addEventListener("resize", onResize);
      return () => {
        disposed = true;
        observer?.disconnect();
        if (idleId) window.cancelIdleCallback(idleId);
        if (timeoutId) window.clearTimeout(timeoutId);
        nightImg.removeEventListener("load", refreshPhoto);
        window.removeEventListener("resize", onResize);
        atmosphericEntry.kill();
        atmosphere?.style.removeProperty("--tt-earth-zoom");
        st.kill();
        tl.kill();
        lens?.destroy();
        el.classList.remove("has-lens", "is-alive", "is-day");
        controlled.forEach((node, index) => {
          const style = originalStyles[index];
          if (style === null) node.removeAttribute("style");
          else node.setAttribute("style", style);
        });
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
              data-earth-image
              src="/brand/cosmic-earth-night.webp"
              srcSet="/brand/cosmic-earth-night.webp 1600w"
              sizes="100vw"
              alt=""
              loading="eager"
              decoding="async"
            />
            <img
              className="tt-tj-bg-day"
              data-earth-image
              src="/brand/cosmic-earth-night.webp"
              srcSet="/brand/cosmic-earth-night.webp 1600w"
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
                <stop offset="0" stopColor="#b9eaff" />
                <stop offset="0.35" stopColor="#1689ff" />
                <stop offset="0.6" stopColor="#4fc5ff" />
                <stop offset="0.82" stopColor="#d7f5ff" />
                <stop offset="1" stopColor="#1689ff" />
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
            <span className="tt-tj-frost"><span className="tt-tj-frost-patches">{Array.from({length:6}, (_, i) => <i key={i} />)}</span></span>
            <span className="tt-tj-mark">
              {/* The main approved brand lockup, without its circular border
                  or duplicate Earth picture. Same Model 05 vector as the site. */}
              <svg className="tt-tj-lockup" viewBox="0 0 620 402" aria-label="Trinity Tech — Design, Build, Grow">
                <defs>
                  <linearGradient id="tt-tj-brand-ink" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#17466c" />
                    <stop offset="1" stopColor="#06182d" />
                  </linearGradient>
                </defs>
                <g fill="url(#tt-tj-brand-ink)">
                  <path d={TRINITY_MARK_PATH} transform="translate(133 3) scale(.72)" />
                  <text x="310" y="309" textAnchor="middle" fontFamily="Space Grotesk, Manrope, Arial, sans-serif" fontSize="65" fontWeight="700" letterSpacing="2.2" textLength="552" lengthAdjust="spacingAndGlyphs">TRINITY TECH</text>
                  <text x="310" y="359" textAnchor="middle" fontFamily="Space Grotesk, Manrope, Arial, sans-serif" fontSize="28" fontWeight="600" letterSpacing="3.1" textLength="435" lengthAdjust="spacingAndGlyphs">DESIGN • BUILD • GROW</text>
                  <path d="M29 350 H76 V353 H29 Z M544 350 H591 V353 H544 Z" />
                </g>
              </svg>
            </span>
            <span className="tt-tj-edge" />
          </div>

          <div className="tt-tj-copy">
            <h2 className="tt-tj-text tt-tj-welcome">
              <WelcomeLockup />
            </h2>
            <p className="tt-tj-text tt-tj-promise"><span>Built for businesses</span><span>that grow.</span></p>
            <p className="tt-tj-text tt-tj-head">
              <span><T>{"Work in the tools"}</T></span>
              <span><T>{"you already trust."}</T></span>
            </p>
            <p className="tt-tj-text tt-tj-tag">
              <span className="tt-tj-line">
                <span className="tt-tj-line-in"><T>{"Your vision. Our code."}</T></span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function WelcomeLockup() {
  const language = useLanguage();
  return <span className="tt-tj-welcome-in">
    {language === "te" ? <>
      <span className="tt-tj-name">TRINITY</span>
      <span className="tt-tj-name">TECH</span>
      <span className="tt-tj-welcome-word">కి స్వాగతం</span>
    </> : <>
      <span className="tt-tj-welcome-word">{language === "de" ? "Willkommen" : "Welcome"}</span>
      <span className="tt-tj-welcome-to">{language === "de" ? "bei" : "to"}</span>
      <span className="tt-tj-name">TRINITY</span>
      <span className="tt-tj-name">TECH</span>
    </>}
  </span>;
}
