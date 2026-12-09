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

/** Painted desert-at-dusk landscape, drawn in SVG so it stays crisp and light. */
function Landscape() {
  return (
    <div className="tt-hf-land" aria-hidden="true">
      <svg className="layer sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6f4a55" />
            <stop offset=".28" stopColor="#b97a72" />
            <stop offset=".55" stopColor="#e3a582" />
            <stop offset=".72" stopColor="#f2c79a" />
            <stop offset="1" stopColor="#f6dcb8" />
          </linearGradient>
          <radialGradient id="hf-sun" cx=".66" cy=".6" r=".45">
            <stop offset="0" stopColor="#fff1d2" stopOpacity=".95" />
            <stop offset=".25" stopColor="#ffd59a" stopOpacity=".55" />
            <stop offset="1" stopColor="#ffd59a" stopOpacity="0" />
          </radialGradient>
          <filter id="hf-clouds" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.0022 0.011" numOctaves="4" seed="7" />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.93  0 0 0 0 0.52  0 0 0 0 0.42  0 0 0 4.2 -2.35"
            />
          </filter>
          <linearGradient id="hf-cloud-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".45" stopColor="#fff" stopOpacity=".7" />
            <stop offset=".62" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="hf-cloud-mask">
            <rect width="1600" height="900" fill="url(#hf-cloud-fade)" />
          </mask>
        </defs>
        <rect width="1600" height="900" fill="url(#hf-sky)" />
        <rect width="1600" height="900" fill="url(#hf-sun)" />
        <rect width="1600" height="900" filter="url(#hf-clouds)" mask="url(#hf-cloud-mask)" opacity=".85" />
      </svg>

      <svg className="layer far" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hf-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c99282" />
            <stop offset="1" stopColor="#e2b9a0" />
          </linearGradient>
        </defs>
        <path
          d="M0 610 L120 585 L210 596 L330 560 L420 575 L560 548 L640 566 L760 552 L880 570 L1000 545 L1120 566 L1240 550 L1360 572 L1480 556 L1600 574 L1600 900 L0 900Z"
          fill="url(#hf-far)"
          opacity=".75"
        />
      </svg>

      <svg className="layer mid" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hf-mesa" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#efdccb" />
            <stop offset=".45" stopColor="#c99a80" />
            <stop offset="1" stopColor="#8f5d4b" />
          </linearGradient>
          <filter id="hf-rock">
            <feTurbulence type="fractalNoise" baseFrequency="0.02 0.004" numOctaves="3" seed="3" />
            <feDisplacementMap in="SourceGraphic" scale="14" />
          </filter>
        </defs>
        <g filter="url(#hf-rock)">
          <path
            d="M-20 900 L-20 520 L60 470 L120 430 L170 420 L230 436 L280 470 L330 512 L360 560 L420 600 L470 640 L520 700 L560 900Z"
            fill="url(#hf-mesa)"
          />
          <path d="M40 520 Q160 500 300 530" stroke="#a0553f" strokeWidth="6" fill="none" opacity=".22" />
          <path d="M20 590 Q180 560 380 600" stroke="#b8664c" strokeWidth="8" fill="none" opacity=".2" />
          <path
            d="M1180 900 L1240 640 L1300 610 L1380 604 L1450 620 L1520 600 L1620 612 L1620 900Z"
            fill="url(#hf-mesa)"
            opacity=".7"
          />
        </g>
      </svg>

      <svg className="layer near" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hf-dune" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#efe3d3" />
            <stop offset=".6" stopColor="#d4bba4" />
            <stop offset="1" stopColor="#a98772" />
          </linearGradient>
          <linearGradient id="hf-dune2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e7d5c2" />
            <stop offset="1" stopColor="#9c7562" />
          </linearGradient>
        </defs>
        <path
          d="M0 720 C200 660 380 690 560 668 C760 644 900 690 1080 664 C1260 640 1420 676 1600 652 L1600 900 L0 900Z"
          fill="url(#hf-dune)"
        />
        <path
          d="M0 800 C240 752 420 790 640 770 C860 750 1040 800 1260 776 C1420 760 1520 780 1600 770 L1600 900 L0 900Z"
          fill="url(#hf-dune2)"
          opacity=".9"
        />
        <g stroke="#fff6ea" strokeOpacity=".35" fill="none" strokeWidth="2">
          <path d="M120 740 C260 712 380 726 500 716" />
          <path d="M700 724 C840 700 960 720 1100 702" />
          <path d="M300 820 C460 796 600 812 760 800" />
        </g>
      </svg>
    </div>
  );
}
