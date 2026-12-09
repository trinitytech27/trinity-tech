import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { prefersReducedMotion } from "./scroll";
import "./hero-frame.css";

type ProjectLike = { slug: string; short?: string; name: string; image: string; category: string };

const MARQUEE = "YOUR VISION. OUR CODE. INFINITE POSSIBILITIES — ";

/**
 * Home hero: a framed landscape card with the Trinity Tech mark in the centre.
 * The mark smears and glows around the cursor (a liquid displacement whose
 * strength follows pointer speed), the landscape drifts in parallax, a
 * project preview card rotates through the live work, and a giant phrase
 * rolls along the bottom, speeding up with scroll.
 */
export default function HeroFrame({ projects }: { projects: ProjectLike[] }) {
  const root = useRef<HTMLElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  // cursor-driven logo smear, tilt and landscape parallax
  useEffect(() => {
    const el = root.current;
    const lg = logo.current;
    if (!el || !lg) return;
    const still = prefersReducedMotion();
    const target = { x: 0.5, y: 0.5, lx: -999, ly: -999 };
    const cur = { x: 0.5, y: 0.5, lx: -999, ly: -999, v: 0 };
    let last = { x: 0, y: 0, t: performance.now() };
    let raf = 0;
    let seed = 0;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width;
      target.y = (e.clientY - r.top) / r.height;
      const lr = lg.getBoundingClientRect();
      target.lx = e.clientX - lr.left;
      target.ly = e.clientY - lr.top;
      const now = performance.now();
      const dt = Math.max(16, now - last.t);
      const speed = Math.hypot(e.clientX - last.x, e.clientY - last.y) / dt;
      cur.v = Math.min(1, cur.v + speed * 0.35);
      last = { x: e.clientX, y: e.clientY, t: now };
      if (cur.lx < -900) {
        cur.lx = target.lx;
        cur.ly = target.ly;
      }
    };
    const onLeave = () => {
      target.x = 0.5;
      target.y = 0.5;
    };

    const tick = () => {
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      cur.lx += (target.lx - cur.lx) * 0.22;
      cur.ly += (target.ly - cur.ly) * 0.22;
      cur.v *= 0.94;
      el.style.setProperty("--px", (cur.x - 0.5).toFixed(4));
      el.style.setProperty("--py", (cur.y - 0.5).toFixed(4));
      lg.style.setProperty("--mx", cur.lx.toFixed(1) + "px");
      lg.style.setProperty("--my", cur.ly.toFixed(1) + "px");
      lg.style.setProperty("--smear", cur.v.toFixed(3));
      disp.current?.setAttribute("scale", (10 + cur.v * 90).toFixed(1));
      if (cur.v > 0.02) {
        seed = (seed + 1) % 600;
        turb.current?.setAttribute("seed", String(Math.floor(seed / 6)));
      }
      raf = requestAnimationFrame(tick);
    };

    if (!still) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // rolling headline: constant drift, faster while the page scrolls
  useEffect(() => {
    const t = track.current;
    if (!t || prefersReducedMotion()) return;
    let x = 0;
    let boost = 0;
    let lastY = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      boost = Math.min(30, boost + Math.abs(window.scrollY - lastY) * 0.25);
      lastY = window.scrollY;
    };
    const tick = () => {
      const half = t.scrollWidth / 2;
      x -= 1.1 + boost;
      boost *= 0.92;
      if (half > 0 && -x >= half) x += half;
      t.style.transform = `translate3d(${x}px,0,0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // project preview card cycles through the published work
  useEffect(() => {
    if (paused || projects.length < 2 || prefersReducedMotion()) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % projects.length), 3800);
    return () => clearInterval(id);
  }, [paused, projects.length]);

  const current = projects.length ? projects[slide % projects.length] : undefined;

  return (
    <section
      ref={root}
      className="tt-hf"
      data-section="Trinity Tech"
      data-stars="text"
      aria-label="Trinity Tech"
    >
      <div className="tt-hf-card">
        <Landscape />
        <span className="tt-hf-grain" aria-hidden="true" />
        <span className="tt-hf-vignette" aria-hidden="true" />

        <span className="tt-hf-badge">Web Development &amp; Digital Solutions</span>
        <span className="tt-hf-badge right">Build · Innovate · Transform</span>

        <div className="tt-hf-center">
          <div ref={logo} className="tt-hf-logo">
            <img className="base" src="/brand/mark-hero.webp" alt="Trinity Tech logo" width={560} height={420} />
            <img className="smear" src="/brand/mark-hero.webp" alt="" aria-hidden="true" />
            <span className="glint" aria-hidden="true" />
          </div>
          <p className="tt-hf-tag">Your Vision. Our Code.</p>
          <p className="tt-hf-sub">Infinite possibilities</p>
        </div>

        <div className="tt-hf-intro">
          <h1 className="tt-hf-title">
            <span>TRINITY</span> <span className="gold">TECH</span>
            <span className="tt-sr"> — Web Development &amp; Digital Solutions</span>
          </h1>
          <p>
            We turn ideas into fast, beautiful websites and digital products that help
            businesses, startups and creators grow online. Tell us the vision. We&apos;ll write
            the code.
          </p>
          <div className="tt-hf-actions">
            <Link to="/project" className="tt-hf-btn solid">
              Start Your Project <ArrowRight size={16} />
            </Link>
            <Link to="/work" className="tt-hf-btn">
              Explore Our Work
            </Link>
          </div>
          <svg className="tt-hf-sign" viewBox="0 0 220 40" aria-hidden="true">
            <path d="M4 28c14-18 22-20 20-6s8 4 16-6 6 14 16 6 10-10 14-2 12 2 20-4 12 6 24 2 30-6 44-2 34 4 56-4" />
          </svg>
        </div>

        {current && (
          <aside
            className="tt-hf-preview"
            aria-label="Recent work"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <Link to={`/work/${current.slug}`} className="shot" aria-label={`View ${current.name}`}>
              {projects.map((p, i) => (
                <img
                  key={p.slug}
                  src={p.image}
                  alt=""
                  loading="lazy"
                  className={i === slide % projects.length ? "on" : ""}
                />
              ))}
              <span className="open">
                <ArrowUpRight size={14} />
              </span>
            </Link>
            <strong>{current.short || current.name}</strong>
            <small>{current.category}</small>
            <div className="dots" role="tablist" aria-label="Choose project">
              {projects.map((p, i) => (
                <button
                  key={p.slug}
                  role="tab"
                  aria-selected={i === slide % projects.length}
                  aria-label={p.short || p.name}
                  onClick={() => setSlide(i)}
                />
              ))}
            </div>
            <Link to="/project" className="tt-hf-cta">
              Start a Project
            </Link>
          </aside>
        )}

        <div className="tt-hf-marquee" aria-hidden="true">
          <div ref={track} className="track">
            <span>{MARQUEE.repeat(3)}</span>
            <span>{MARQUEE.repeat(3)}</span>
          </div>
        </div>
      </div>

      {/* liquid smear filter for the logo */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <filter id="tt-hf-liquid" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="1" result="n" />
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </svg>
    </section>
  );
}

/** Background photo for the hero card, drifting slightly with the cursor. */
function Landscape() {
  return (
    <div className="tt-hf-land" aria-hidden="true">
      <img
        className="layer photo"
        src="/brand/hero-mountain.webp"
        srcSet="/brand/hero-mountain-1000.webp 1000w, /brand/hero-mountain.webp 2000w"
        sizes="100vw"
        alt=""
        width={2000}
        height={1125}
        decoding="async"
      />
    </div>
  );
}
