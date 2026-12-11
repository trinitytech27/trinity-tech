import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { prefersReducedMotion } from "./scroll";
import TOutline from "./TOutline";
import "./hero-frame.css";

type ProjectLike = { slug: string; short?: string; name: string; image: string; category: string };

const MARQUEE = "YOUR VISION. OUR CODE. INFINITE POSSIBILITIES — ";

/**
 * Home hero: a framed landscape card with the Trinity Tech mark in the centre.
 * The mark tilts gently with the cursor, the landscape drifts in parallax, a
 * project preview card rotates through the live work, and a giant phrase
 * rolls along the bottom, speeding up with scroll.
 */
export default function HeroFrame({ projects }: { projects: ProjectLike[] }) {
  const root = useRef<HTMLElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  // the site header floats over the card: track its height so the card can
  // reach up behind it while the hero content keeps its place
  useEffect(() => {
    const el = root.current;
    const header = document.querySelector<HTMLElement>(".scrapbook-header");
    if (!el || !header) return;
    const sync = () => el.style.setProperty("--hf-nav", header.offsetHeight + "px");
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // cursor-driven logo tilt and landscape parallax
  useEffect(() => {
    const el = root.current;
    const lg = logo.current;
    if (!el || !lg) return;
    const still = prefersReducedMotion();
    const target = { x: 0.5, y: 0.5 };
    const cur = { x: 0.5, y: 0.5 };
    let raf = 0;

    // the loop runs only while the tilt is catching up with the pointer,
    // so an idle hero costs nothing
    const tick = () => {
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      el.style.setProperty("--px", (cur.x - 0.5).toFixed(4));
      el.style.setProperty("--py", (cur.y - 0.5).toFixed(4));
      if (Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) < 0.0008) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width;
      target.y = (e.clientY - r.top) / r.height;
      wake();
    };
    const onLeave = () => {
      target.x = 0.5;
      target.y = 0.5;
      wake();
    };

    if (!still) {
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave);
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
    let on = false;
    // its width only changes on resize: measure then, never per frame
    let half = t.scrollWidth / 2;
    const ro = new ResizeObserver(() => (half = t.scrollWidth / 2));
    ro.observe(t);
    const onScroll = () => {
      if (!on) return;
      boost = Math.min(30, boost + Math.abs(window.scrollY - lastY) * 0.25);
      lastY = window.scrollY;
    };
    const tick = () => {
      x -= 1.1 + boost;
      boost *= 0.92;
      if (half > 0 && -x >= half) x += half;
      t.style.transform = `translate3d(${x}px,0,0)`;
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    // it only rolls while it can be seen
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      lastY = window.scrollY;
      if (on && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(t);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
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
            <img className="base" src="/brand/trinity-logo.webp" alt="Trinity Tech logo" width={645} height={418} />
            <TOutline area={root} />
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
